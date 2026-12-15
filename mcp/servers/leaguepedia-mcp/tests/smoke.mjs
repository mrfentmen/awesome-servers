import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], { stdio: ["pipe", "pipe", "pipe"] });

let stderr = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk) => {
  stderr += chunk;
});

let nextId = 1;
const pending = new Map();
const lines = createInterface({ input: child.stdout });
lines.on("line", (line) => {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    return;
  }
  if (typeof message.id === "number" && pending.has(message.id)) {
    const { resolve, reject, timer } = pending.get(message.id);
    pending.delete(message.id);
    clearTimeout(timer);
    if (message.error) reject(new Error(message.error.message ?? JSON.stringify(message.error)));
    else resolve(message.result);
  }
});

function rpc(method, params, timeoutMs = 60_000) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Timeout waiting for ${method}`));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
}

function notify(method, params) {
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method, params })}\n`);
}

function textOf(result) {
  return (result.content ?? []).find((item) => item.type === "text")?.text ?? "";
}

function fail(message) {
  process.stderr.write(`smoke failed: ${message}\n`);
  if (stderr.trim()) process.stderr.write(`server stderr:\n${stderr}\n`);
  child.kill();
  process.exit(1);
}

process.on("uncaughtException", (error) => fail(error.message));
process.on("unhandledRejection", (error) => fail(error instanceof Error ? error.message : String(error)));

async function callTool(name, args) {
  const result = await rpc("tools/call", { name, arguments: args });
  if (result.isError) throw new Error(`${name} returned an error: ${textOf(result)}`);
  return textOf(result);
}

async function main() {
  const init = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "leaguepedia-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "get_matches",
    "get_player",
    "get_scoreboard",
    "get_team",
    "get_tournaments",
    "list_tables",
    "query_table",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const tables = await callTool("list_tables", { filter: "Tournaments" });
  if (!tables.includes("Tournaments")) throw new Error("list_tables output missing Tournaments");

  const query = await callTool("query_table", { table: "Teams", fields: "Name,Region", where: 'Name="T1"', limit: 1 });
  if (!query.includes("Name: T1")) throw new Error("query_table output missing T1");

  const player = await callTool("get_player", { name: "Faker" });
  if (!player.includes("Player: Faker")) throw new Error("get_player output missing Faker");

  const matches = await callTool("get_matches", { team: "T1", limit: 1 });
  if (!matches.includes("Matches:")) throw new Error("get_matches output missing header");

  const tournaments = await callTool("get_tournaments", { league: "LEC", limit: 1 });
  if (!tournaments.includes("Tournaments:")) throw new Error("get_tournaments output missing header");

  const team = await callTool("get_team", { name: "T1", includePlayers: false });
  if (!team.includes("Team: T1")) throw new Error("get_team output missing T1");

  const scoreboard = await callTool("get_scoreboard", { player: "Faker", limit: 1 });
  if (!scoreboard.includes("Scoreboard:")) throw new Error("get_scoreboard output missing header");

  const invalid = await rpc("tools/call", { name: "query_table", arguments: { table: "Bad Table", fields: "Name" } });
  if (!invalid.isError) throw new Error("invalid table should return an error result");

  process.stdout.write("smoke ok: 7 tools, live tables, query, player, matches, tournaments, team, scoreboard\n");
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
