import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, chmodSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "tic80-mcp-smoke-"));
const binDir = join(dir, "bin");
mkdirSync(binDir);
const stub = join(binDir, "tic80");
writeFileSync(
  stub,
  `#!/bin/sh
cmd=""
seen_cmd=0
for arg in "$@"; do
  if [ "$seen_cmd" = "1" ]; then
    cmd="$arg"
    seen_cmd=0
  elif [ "$arg" = "--cmd" ]; then
    seen_cmd=1
  fi
done
if [ -z "$cmd" ]; then
  echo "trace: hello from cart"
  exit 0
fi
line=""
old_ifs="$IFS"
IFS="&"
for part in $cmd; do
  # trim spaces
  part=$(printf '%s' "$part" | sed 's/^ *//; s/ *$//')
  case "$part" in
    new*) echo "new ok" ;;
    load*) : ;;
    save*)
      file=$(printf '%s' "$part" | sed 's/^save *//')
      printf 'TICDATA' > "$file"
      echo "saved"
      ;;
    export*)
      out=$(printf '%s' "$part" | awk '{print $3}')
      printf 'EXPORTDATA' > "$out"
      echo "exported"
      ;;
    exit*) : ;;
  esac
done
IFS="$old_ifs"
exit 0
`,
);
chmodSync(stub, 0o755);

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, TIC80_BIN: stub },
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
    clientInfo: { name: "tic80-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = ["export_html", "export_native", "export_sound", "export_sprites", "inspect_cart", "new_cart", "run_cart"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const cart = join(dir, "game.tic");
  const created = await callTool("new_cart", { outputPath: cart, language: "lua" });
  if (!created.includes("Created:") || !existsSync(cart)) throw new Error("new_cart did not write the cart");

  const inspected = await callTool("inspect_cart", { cartPath: cart });
  if (!inspected.includes("Kind: Binary TIC cartridge")) throw new Error("inspect_cart output missing kind");

  const html = join(dir, "game.html");
  const exportedHtml = await callTool("export_html", { cartPath: cart, outputPath: html });
  if (!exportedHtml.includes("Format: html") || !existsSync(html)) throw new Error("export_html did not write output");

  const native = join(dir, "game.bin");
  const exportedNative = await callTool("export_native", { cartPath: cart, outputPath: native, target: "linux" });
  if (!exportedNative.includes("Format: native linux") || !existsSync(native)) {
    throw new Error("export_native did not write output");
  }

  const sprites = join(dir, "sprites.gif");
  const exportedSprites = await callTool("export_sprites", { cartPath: cart, outputPath: sprites, bank: 1 });
  if (!exportedSprites.includes("Format: sprites") || !existsSync(sprites)) {
    throw new Error("export_sprites did not write output");
  }

  const sound = join(dir, "sound.wav");
  const exportedSound = await callTool("export_sound", { cartPath: cart, outputPath: sound, kind: "music", id: 2 });
  if (!exportedSound.includes("Format: sound music") || !existsSync(sound)) {
    throw new Error("export_sound did not write output");
  }

  const ran = await callTool("run_cart", { cartPath: cart, timeoutMs: 1000 });
  if (!ran.includes("Status: exited") || !ran.includes("trace: hello from cart")) {
    throw new Error("run_cart output missing expected lines");
  }

  const bad = await rpc("tools/call", { name: "export_html", arguments: { cartPath: join(dir, "missing.tic"), outputPath: join(dir, "x.html") } });
  if (!bad.isError) throw new Error("missing cart should return an error result");

  process.stdout.write("smoke ok: 7 tools, new, inspect, export html/native/sprites/sound, run\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
