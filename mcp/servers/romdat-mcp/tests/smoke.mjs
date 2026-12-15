import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "romdat-mcp-smoke-"));
const datPath = join(dir, "test.dat");
const romPath = join(dir, "alpha.bin");
const reportPath = join(dir, "report.json");
writeFileSync(
  datPath,
  `<?xml version="1.0"?>
<datafile>
  <header><name>Smoke DAT</name><version>2026-12-01</version></header>
  <game name="Alpha">
    <rom name="alpha.bin" size="9" crc="cbf43926" md5="25f9e794323b453885f5181f1b624d0b" sha1="f7c3bc1d808e04732adf679965ccc34ca7ae3441"/>
  </game>
</datafile>
`,
);
writeFileSync(romPath, "123456789");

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

function textOf(result) {
  return (result.content ?? []).find((item) => item.type === "text")?.text ?? "";
}

function fail(message) {
  process.stderr.write(`smoke failed: ${message}\n`);
  if (stderr.trim()) process.stderr.write(`server stderr:\n${stderr}\n`);
  child.kill();
  rmSync(dir, { recursive: true, force: true });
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
    clientInfo: { name: "romdat-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "export_report",
    "find_missing",
    "hash_file",
    "identify_file",
    "parse_dat",
    "verify_file",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const parsed = await callTool("parse_dat", { datPath });
  if (!parsed.includes("Games: 1")) throw new Error("parse_dat output missing Games: 1");

  const hashed = await callTool("hash_file", { filePath: romPath });
  if (!hashed.includes("CRC32: cbf43926")) throw new Error("hash_file output missing CRC32");

  const verified = await callTool("verify_file", { datPath, filePath: romPath });
  if (!verified.includes("Result: MATCH")) throw new Error("verify_file output missing MATCH");

  const identified = await callTool("identify_file", { filePath: romPath, datPath: dir });
  if (!identified.includes("Result: MATCH")) throw new Error("identify_file output missing MATCH");

  const missing = await callTool("find_missing", { datPath, romDirectory: dir });
  if (!missing.includes("Missing ROMs: 0")) throw new Error("find_missing output missing zero missing");

  const report = await callTool("export_report", {
    datPath,
    romDirectory: dir,
    outputPath: reportPath,
    format: "json",
  });
  if (!report.includes("Report written:")) throw new Error("export_report output missing header");
  const parsedReport = JSON.parse(readFileSync(reportPath, "utf8"));
  if (parsedReport.summary.matchedRoms !== 1) throw new Error("report JSON missing matched ROM");

  const bad = await rpc("tools/call", { name: "parse_dat", arguments: { datPath: join(dir, "nope.dat") } });
  if (!bad.isError) throw new Error("missing DAT should return an error result");

  process.stdout.write("smoke ok: 6 tools, parse, hash, verify, identify, missing, report\n");
  lines.close();
  child.kill();
  rmSync(dir, { recursive: true, force: true });
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
