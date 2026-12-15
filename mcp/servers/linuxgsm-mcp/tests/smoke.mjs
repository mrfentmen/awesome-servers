import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "linuxgsm-mcp-smoke-"));
const serverDir = join(dir, "servers");
const serverPath = join(serverDir, "csgoserver");
mkdirSync(join(serverPath, "log", "script"), { recursive: true });
writeFileSync(
  join(serverPath, "csgoserver"),
  `#!/bin/sh
case "$1" in
  status) echo "csgoserver: running" ;;
  details) echo "Server: csgoserver"; echo "Status: ONLINE" ;;
  start|stop|restart|update) echo "csgoserver: $1 done" ;;
  *) echo "unknown command $1" >&2; exit 1 ;;
esac
exit 0
`,
);
writeFileSync(
  join(serverPath, "log", "script", "csgoserver-script-2026-01-01.log"),
  "log line 1\nlog line 2\n",
);

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, LINUXGSM_DIR: serverDir },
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
    clientInfo: { name: "linuxgsm-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "get_details",
    "get_logs",
    "get_status",
    "list_servers",
    "restart_server",
    "start_server",
    "stop_server",
    "update_server",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const servers = await callTool("list_servers", {});
  if (!servers.includes("Servers (1):") || !servers.includes("1. csgoserver |")) {
    throw new Error("list_servers output missing server");
  }

  const allowlist = ["csgoserver"];
  const status = await callTool("get_status", { server: "csgoserver", allowlist });
  if (!status.includes("csgoserver: running")) throw new Error("get_status output missing status");

  const details = await callTool("get_details", { server: "csgoserver", allowlist });
  if (!details.includes("Status: ONLINE")) throw new Error("get_details output missing details");

  const started = await callTool("start_server", { server: "csgoserver", allowlist });
  if (!started.includes("Command: start") || !started.includes("csgoserver: start done")) {
    throw new Error("start_server output missing expected lines");
  }

  const stopped = await callTool("stop_server", { server: "csgoserver", allowlist });
  if (!stopped.includes("csgoserver: stop done")) throw new Error("stop_server output missing expected lines");

  const restarted = await callTool("restart_server", { server: "csgoserver", allowlist });
  if (!restarted.includes("csgoserver: restart done")) throw new Error("restart_server output missing expected lines");

  const updated = await callTool("update_server", { server: "csgoserver", allowlist });
  if (!updated.includes("csgoserver: update done")) throw new Error("update_server output missing expected lines");

  const logs = await callTool("get_logs", { server: "csgoserver", allowlist, logType: "script", lines: 10 });
  if (!logs.includes("log line 2") || !logs.includes("Showing: last 2 of 2 lines")) {
    throw new Error("get_logs output missing log lines");
  }

  const denied = await rpc("tools/call", { name: "get_status", arguments: { server: "csgoserver", allowlist: ["otherserver"] } });
  if (!denied.isError) throw new Error("server outside the allowlist should return an error result");

  process.stdout.write("smoke ok: 8 tools, list, status, details, logs, start/stop/restart/update\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
