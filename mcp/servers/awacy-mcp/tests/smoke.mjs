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
    clientInfo: { name: "awacy-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "compare_games",
    "dataset_info",
    "get_status",
    "list_by_anticheat",
    "list_linux_native",
    "search_games",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const info = await callTool("dataset_info", {});
  if (!info.includes("Dataset: Are We Anti-Cheat Yet")) throw new Error("dataset_info output missing header");
  if (!/Games: \d+/.test(info)) throw new Error("dataset_info output missing game count");

  const search = await callTool("search_games", { query: "Valorant", limit: 2 });
  if (!search.includes("Valorant")) throw new Error("search_games output missing Valorant");

  const status = await callTool("get_status", { game: "Valorant" });
  if (!status.includes("Game: Valorant")) throw new Error("get_status output missing Valorant");

  const byAc = await callTool("list_by_anticheat", { anticheat: "Vanguard", limit: 2 });
  if (!byAc.includes("Games with anti-cheat")) throw new Error("list_by_anticheat output missing header");

  const native = await callTool("list_linux_native", { limit: 2 });
  if (!native.includes("Linux-native games:")) throw new Error("list_linux_native output missing header");

  const compare = await callTool("compare_games", { games: ["Valorant", "Apex Legends"] });
  if (!compare.includes("Comparison: 2 games")) throw new Error("compare_games output missing header");

  const bad = await rpc("tools/call", { name: "compare_games", arguments: { games: ["Valorant", "zzzznotexist12345"] } });
  if (!bad.isError) throw new Error("unknown game in compare_games should return an error result");

  process.stdout.write("smoke ok: 6 tools, live dataset, search, status, anti-cheat, native, compare\n");
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
