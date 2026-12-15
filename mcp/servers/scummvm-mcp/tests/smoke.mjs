import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, chmodSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "scummvm-mcp-smoke-"));
const binDir = join(dir, "bin");
const gameDir = join(dir, "games");
mkdirSync(binDir);
mkdirSync(gameDir);
const stub = join(binDir, "scummvm");
writeFileSync(
  stub,
  `#!/bin/sh
for arg in "$@"; do
  case "$arg" in
    --version) echo "ScummVM 2.8.1"; exit 0 ;;
    --list-audio-devices) echo "alsa"; echo "pulse"; exit 0 ;;
    --detect) echo "Game: monkey (ScummVM Monkey Island)"; exit 0 ;;
    --auto-detect) echo "auto"; exit 0 ;;
  esac
done
exit 0
`,
);
chmodSync(stub, 0o755);
const configPath = join(dir, "scummvm.ini");
writeFileSync(
  configPath,
  `[scummvm]
fullscreen=false
music_driver=auto

[monkey]
path=/games/monkey
description=Monkey Island
`,
);

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, SCUMMVM_BIN: stub },
});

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

function textOf(result) {
  return (result.content ?? []).find((item) => item.type === "text")?.text ?? "";
}

function cleanup() {
  rmSync(dir, { recursive: true, force: true });
}

function fail(message) {
  process.stderr.write(`smoke failed: ${message}\n`);
  if (stderr.trim()) process.stderr.write(`server stderr:\n${stderr}\n`);
  child.kill();
  cleanup();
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
    clientInfo: { name: "scummvm-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = ["detect_games", "get_version", "launch_game", "list_audio_devices", "read_config", "set_config"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const version = await callTool("get_version", {});
  if (!version.includes("ScummVM 2.8.1")) throw new Error("get_version output missing version");

  const devices = await callTool("list_audio_devices", {});
  if (!devices.includes("alsa") || !devices.includes("pulse")) throw new Error("list_audio_devices output missing devices");

  const detected = await callTool("detect_games", { path: gameDir });
  if (!detected.includes("Game: monkey")) throw new Error("detect_games output missing game");

  const launched = await callTool("launch_game", { path: gameDir, gameId: "monkey", configPath });
  if (!launched.includes("Launched: monkey") || !launched.includes("PID:")) {
    throw new Error("launch_game output missing fields");
  }

  const read = await callTool("read_config", { configPath });
  if (!read.includes("[monkey]") || !read.includes("  description = Monkey Island")) {
    throw new Error("read_config output missing section or setting");
  }

  const updated = await callTool("set_config", { configPath, section: "monkey", settings: { fullscreen: "true" } });
  if (!updated.includes("Updated:") || !updated.includes("Settings set: fullscreen")) {
    throw new Error("set_config output missing fields");
  }
  const content = readFileSync(configPath, "utf8");
  if (!content.includes("fullscreen=true")) throw new Error("config file was not updated");

  const bad = await rpc("tools/call", { name: "read_config", arguments: { configPath: join(dir, "missing.ini") } });
  if (!bad.isError) throw new Error("missing config should return an error result");
  if (!existsSync(configPath)) throw new Error("config file should exist");

  process.stdout.write("smoke ok: 6 tools, version, audio devices, detect, launch, config read/set\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
