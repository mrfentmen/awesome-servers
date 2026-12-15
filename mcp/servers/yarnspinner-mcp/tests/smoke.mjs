import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, chmodSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "yarnspinner-mcp-smoke-"));
const binDir = join(dir, "bin");
mkdirSync(binDir);
const stub = join(binDir, "ysc");
writeFileSync(
  stub,
  `#!/bin/sh
cmd="$1"
shift
case "$cmd" in
  compile)
    outdir=""
    name=""
    while [ $# -gt 0 ]; do
      case "$1" in
        --output-directory) outdir="$2"; shift 2;;
        --output-name) name="$2"; shift 2;;
        *) shift;;
      esac
    done
    mkdir -p "$outdir"
    printf 'PROG' > "$outdir/$name.yarnc"
    printf 'id,text\\n' > "$outdir/$name-Lines.csv"
    printf 'id,meta\\n' > "$outdir/$name-Metadata.csv"
    echo "Compiled OK"
    exit 0
    ;;
  run)
    IFS= read -r line
    echo "Narrator: Hello from yarn"
    echo "Choice: $line"
    exit 0
    ;;
  extract)
    out=""
    while [ $# -gt 0 ]; do
      if [ "$1" = "--output" ]; then out="$2"; shift 2; else shift; fi
    done
    printf 'character,text,id\\nNarrator,Hello from yarn,line:1\\n' > "$out"
    echo "Extracted OK"
    exit 0
    ;;
  *)
    echo "bad command $cmd" >&2
    exit 1
    ;;
esac
`,
);
chmodSync(stub, 0o755);
const storyPath = join(dir, "story.yarn");
writeFileSync(
  storyPath,
  `title: Start
tags: intro
---
Narrator: Hello from yarn
-> Next
===
title: Next
---
Narrator: Done.
===
`,
);

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, YSC_BIN: stub },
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
    clientInfo: { name: "yarnspinner-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = ["compile_yarn", "extract_lines", "list_nodes", "run_yarn", "validate_project"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const nodes = await callTool("list_nodes", { files: [storyPath] });
  if (!nodes.includes("Nodes (2):") || !nodes.includes("Start (story.yarn line 1)")) {
    throw new Error("list_nodes output missing nodes");
  }

  const outDir = join(dir, "build");
  const compiled = await callTool("compile_yarn", { files: [storyPath], outputDirectory: outDir });
  if (!compiled.includes("Compiled OK") || !existsSync(join(outDir, "story.yarnc"))) {
    throw new Error("compile_yarn did not write the program file");
  }

  const validated = await callTool("validate_project", { files: [storyPath] });
  if (!validated.includes("Valid:") || !validated.includes("Compiled OK")) {
    throw new Error("validate_project output missing fields");
  }

  const ran = await callTool("run_yarn", { files: [storyPath], inputs: ["1"] });
  if (!ran.includes("Hello from yarn") || !ran.includes("Choice: 1")) {
    throw new Error("run_yarn output missing expected lines");
  }

  const csv = join(dir, "lines.csv");
  const extracted = await callTool("extract_lines", { files: [storyPath], outputPath: csv });
  if (!extracted.includes("Extracted: 1 file(s)") || !existsSync(csv)) {
    throw new Error("extract_lines did not write the CSV file");
  }

  const bad = await rpc("tools/call", { name: "list_nodes", arguments: { files: [join(dir, "missing.yarn")] } });
  if (!bad.isError) throw new Error("missing file should return an error result");

  process.stdout.write("smoke ok: 5 tools, list nodes, compile, validate, run, extract\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
