import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, chmodSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "love2d-mcp-smoke-"));
const binDir = join(dir, "bin");
const projectDir = join(dir, "mygame");
mkdirSync(binDir);
mkdirSync(projectDir);
const stub = join(binDir, "love");
writeFileSync(
  stub,
  `#!/bin/sh
echo "love ran $1"
exit 0
`,
);
chmodSync(stub, 0o755);
writeFileSync(join(projectDir, "main.lua"), "function love.draw()\n  love.graphics.print('hi', 10, 10)\nend\n");
writeFileSync(
  join(projectDir, "conf.lua"),
  'function love.conf(t)\n  t.identity = "smoke"\n  t.window.width = 320\n  t.window.height = 240\nend\n',
);

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, LOVE_BIN: stub },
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
    clientInfo: { name: "love2d-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = ["inspect_project", "package_love", "read_docs", "run_game", "validate_project"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const inspected = await callTool("inspect_project", { projectPath: projectDir });
  if (!inspected.includes("Type: directory") || !inspected.includes("Window: 320x240")) {
    throw new Error("inspect_project output missing fields");
  }

  const validated = await callTool("validate_project", { projectPath: projectDir });
  if (!validated.includes("main.lua: present") || !validated.includes("Warnings (0):")) {
    throw new Error("validate_project output missing fields");
  }

  const lovePath = join(dir, "mygame.love");
  const packed = await callTool("package_love", { projectDir, outputPath: lovePath });
  if (!packed.includes("Files: 2") || !existsSync(lovePath)) throw new Error("package_love did not write the archive");

  const packedInspect = await callTool("inspect_project", { projectPath: lovePath });
  if (!packedInspect.includes("Type: .love archive") || !packedInspect.includes("main.lua: yes")) {
    throw new Error("inspect_project on .love output missing fields");
  }

  const ran = await callTool("run_game", { gamePath: projectDir, timeoutMs: 1000 });
  if (!ran.includes("love ran") || !ran.includes("Status: exited")) throw new Error(`run_game output missing fields: ${JSON.stringify(ran)}`);

  const docs = await callTool("read_docs", { topic: "graphics" });
  if (!docs.includes("Love2D docs: graphics") || !docs.includes("love.graphics.setColor")) {
    throw new Error("read_docs output missing fields");
  }

  const noMain = join(dir, "nomain");
  mkdirSync(noMain);
  writeFileSync(join(noMain, "readme.txt"), "x");
  const bad = await rpc("tools/call", { name: "validate_project", arguments: { projectPath: noMain } });
  if (!bad.isError) throw new Error("project without main.lua should return an error result");

  process.stdout.write("smoke ok: 5 tools, inspect, validate, package, run, docs\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
