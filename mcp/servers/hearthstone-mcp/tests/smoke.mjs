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
    clientInfo: { name: "hearthstone-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "get_card",
    "get_cards_by_class",
    "get_cards_by_set",
    "list_classes",
    "list_keywords",
    "list_sets",
    "search_cards",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const search = await callTool("search_cards", { query: "Fireball", limit: 2 });
  if (!search.includes("Cards:") || !search.includes("Fireball")) throw new Error("search_cards output missing Fireball");

  const card = await callTool("get_card", { nameOrId: "CORE_CS2_029" });
  if (!card.includes("Card: Fireball")) throw new Error("get_card output missing Fireball");

  const sets = await callTool("list_sets", {});
  if (!sets.includes("Sets:")) throw new Error("list_sets output missing header");

  const classes = await callTool("list_classes", {});
  if (!classes.includes("Classes:")) throw new Error("list_classes output missing header");

  const keywords = await callTool("list_keywords", {});
  if (!keywords.includes("Keywords:")) throw new Error("list_keywords output missing header");

  const byClass = await callTool("get_cards_by_class", { cardClass: "MAGE", limit: 2 });
  if (!byClass.includes("Cards for class MAGE:")) throw new Error("get_cards_by_class output missing header");

  const bySet = await callTool("get_cards_by_set", { set: "CORE", limit: 2 });
  if (!bySet.includes("Cards in set CORE:")) throw new Error("get_cards_by_set output missing header");

  const bad = await rpc("tools/call", { name: "get_cards_by_class", arguments: { cardClass: "NOPE" } });
  if (!bad.isError) throw new Error("unknown class should return an error result");

  process.stdout.write("smoke ok: 7 tools, live cards, search, card, sets, classes, keywords, by class, by set\n");
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
