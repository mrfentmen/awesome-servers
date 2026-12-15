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

function rpc(method, params, timeoutMs = 30_000) {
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

function toolText(result) {
  const block = (result.content ?? []).find((item) => item.type === "text");
  return block?.text ?? "";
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
  if (result.isError) throw new Error(`${name} returned an error: ${toolText(result)}`);
  return toolText(result);
}

async function main() {
  const init = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "enka-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = ["get_character_builds", "get_player_info", "get_showcase", "list_characters", "summarize_build"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const giInfo = await callTool("get_player_info", { uid: "618285856", game: "genshin" });
  if (!giInfo.includes("UID: 618285856")) throw new Error("Genshin player info missing UID");

  const giShowcase = await callTool("get_showcase", { uid: "618285856" });
  if (!giShowcase.includes("Showcase (")) throw new Error("Genshin showcase missing header");

  const giBuilds = await callTool("get_character_builds", { uid: "618285856", game: "genshin" });
  if (!giBuilds.includes("Builds (")) throw new Error("Genshin builds missing header");

  const giSummary = await callTool("summarize_build", { uid: "618285856", game: "genshin" });
  if (!giSummary.includes("Character:")) throw new Error("Genshin build summary missing character");

  const hsrList = await callTool("list_characters", { uid: "800069903", game: "hsr" });
  if (!hsrList.includes("Characters (")) throw new Error("HSR character list missing header");

  const zzzInfo = await callTool("get_player_info", { uid: 1316621282, game: "zzz" });
  if (!zzzInfo.includes("Game: Zenless Zone Zero")) throw new Error("ZZZ player info missing game");

  const badUid = await rpc("tools/call", { name: "get_player_info", arguments: { uid: "1", game: "genshin" } });
  if (!badUid.isError) throw new Error("bad UID should return an error result");
  if (!toolText(badUid).includes("UID must be 5 to 15 digits")) throw new Error("bad UID error is unclear");

  const missingAvatar = await rpc("tools/call", {
    name: "summarize_build",
    arguments: { uid: "618285856", game: "genshin", avatar_id: "999999999" },
  });
  if (!missingAvatar.isError) throw new Error("unknown avatar should return an error result");
  if (!toolText(missingAvatar).includes("not in the showcase")) throw new Error("unknown avatar error is unclear");

  process.stdout.write("smoke ok: 5 tools, Genshin/HSR/ZZZ live calls, validation errors\n");
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
