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
    clientInfo: { name: "hangar-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "get_download_url",
    "get_plugin",
    "get_version",
    "list_channels",
    "list_versions",
    "search_plugins",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const search = await callTool("search_plugins", { query: "worldedit", limit: 2 });
  if (!search.includes("Projects:")) throw new Error("search output missing header");
  if (!search.includes("WorldEdit")) throw new Error("search output missing WorldEdit");

  const plugin = await callTool("get_plugin", { project: "EngineHub/WorldEdit" });
  if (!plugin.includes("Project: WorldEdit")) throw new Error("plugin output missing WorldEdit");

  const versions = await callTool("list_versions", { project: "WorldEdit", limit: 1 });
  if (!versions.includes("Versions:")) throw new Error("versions output missing header");
  const match = versions.match(/^1\. (.+?) \(id \d+\)/m);
  if (!match) throw new Error("versions output missing version line");
  const versionName = match[1];

  const version = await callTool("get_version", { project: "WorldEdit", version: versionName });
  if (!version.includes(`Version: ${versionName}`)) throw new Error("version output missing version name");

  const download = await callTool("get_download_url", {
    project: "WorldEdit",
    version: versionName,
    platform: "PAPER",
  });
  if (!download.includes("Download:")) throw new Error("download output missing header");
  if (!download.includes("URL:")) throw new Error("download output missing URL");

  const channels = await callTool("list_channels", { project: "WorldEdit" });
  if (!channels.includes("Channels for")) throw new Error("channels output missing header");

  const badPlatform = await rpc("tools/call", {
    name: "get_download_url",
    arguments: { project: "WorldEdit", version: versionName, platform: "VELOCITY" },
  });
  if (!badPlatform.isError) throw new Error("unavailable platform should return an error result");

  process.stdout.write("smoke ok: 6 tools, live Hangar search, plugin, versions, download, channels\n");
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
