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

function rpc(method, params, timeoutMs = 40_000) {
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
    clientInfo: { name: "tetrio-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "get_achievements",
    "get_leaderboard",
    "get_news",
    "get_records",
    "get_user",
    "get_user_records",
    "get_user_summaries",
    "search_users",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const user = await callTool("get_user", { user: "turtle" });
  if (!user.includes("User: turtle")) throw new Error("get_user output missing turtle");

  const summaries = await callTool("get_user_summaries", { user: "turtle", gamemode: "league" });
  if (!summaries.includes("League summary for turtle:")) throw new Error("summaries output missing header");

  const leaderboard = await callTool("get_leaderboard", { board: "league", limit: 2 });
  if (!leaderboard.includes("Leaderboard: league")) throw new Error("leaderboard output missing header");
  if (!leaderboard.includes("Next after:") && !leaderboard.includes("showing 0")) {
    // Next after is optional only when the API returns no cursor.
    if (!/showing \d+ entries/.test(leaderboard)) throw new Error("leaderboard output missing entries");
  }

  const search = await callTool("search_users", { connection: "discord", kind: "id", value: "1" });
  if (!search.includes("Users found:")) throw new Error("search_users output missing header");

  const userRecords = await callTool("get_user_records", { user: "turtle", gamemode: "40l", limit: 1 });
  if (!userRecords.includes("Records for turtle")) throw new Error("get_user_records output missing header");

  const records = await callTool("get_records", { leaderboard: "40l_global", limit: 1 });
  if (!records.includes("Records: 40l_global")) throw new Error("get_records output missing header");

  const news = await callTool("get_news", { stream: "global", limit: 1 });
  if (!news.includes("News for global:")) throw new Error("get_news output missing header");

  const achievements = await callTool("get_achievements", { user: "turtle", limit: 2 });
  if (!achievements.includes("Achievements for turtle:")) throw new Error("get_achievements output missing header");

  const missing = await rpc("tools/call", { name: "get_user", arguments: { user: "zzzznotexist12345" } });
  if (!missing.isError) throw new Error("unknown user should return an error result");

  process.stdout.write("smoke ok: 8 tools, live user, summaries, leaderboard, search, records, news, achievements\n");
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
