import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, chmodSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "inkle-mcp-smoke-"));
const binDir = join(dir, "bin");
mkdirSync(binDir);
const stub = join(binDir, "inklecate");
writeFileSync(
  stub,
  `#!/bin/sh
if [ "$1" = "-p" ]; then
  echo "Hello from ink"
  echo "1: Left"
  echo "2: Right"
  IFS= read -r line
  echo "You chose $line"
  exit 0
fi
if [ "$1" = "-o" ]; then
  printf '{"inkVersion":21}' > "$2"
  echo "Compiled OK"
  exit 0
fi
echo "bad args" >&2
exit 1
`,
);
chmodSync(stub, 0o755);
const storyPath = join(dir, "story.ink");
writeFileSync(
  storyPath,
  `VAR score = 0
=== start ===
Hello from ink
* [Left] -> left
=== left ===
You chose 1.
-> END
`,
);

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, INKLECATE_BIN: stub },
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
    clientInfo: { name: "inkle-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = ["compile_story", "inspect_story", "run_story", "validate_story"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const inspected = await callTool("inspect_story", { storyPath });
  if (!inspected.includes("Knots (2): start") || !inspected.includes("left")) {
    throw new Error("inspect_story output missing knots");
  }

  const outputPath = join(dir, "story.json");
  const compiled = await callTool("compile_story", { storyPath, outputPath });
  if (!compiled.includes("Compiled OK") || !existsSync(outputPath)) {
    throw new Error("compile_story did not write the output");
  }

  const validated = await callTool("validate_story", { storyPath });
  if (!validated.includes("Valid:") || !validated.includes("Compiled OK")) {
    throw new Error("validate_story output missing fields");
  }

  const ran = await callTool("run_story", { storyPath, inputs: ["1"] });
  if (!ran.includes("Hello from ink") || !ran.includes("You chose 1")) {
    throw new Error("run_story transcript missing expected lines");
  }

  const bad = await rpc("tools/call", { name: "inspect_story", arguments: { storyPath: join(dir, "missing.ink") } });
  if (!bad.isError) throw new Error("missing story should return an error result");

  process.stdout.write("smoke ok: 4 tools, inspect, compile, validate, run\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
