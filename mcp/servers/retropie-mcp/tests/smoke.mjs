import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "retropie-mcp-smoke-"));
const esSystemsPath = join(dir, "es_systems.cfg");
const gamelistPath = join(dir, "gamelist.xml");
const configDir = join(dir, "configs");
mkdirSync(join(configDir, "all"), { recursive: true });
mkdirSync(join(configDir, "nes"), { recursive: true });
writeFileSync(
  esSystemsPath,
  `<systemList><system><name>nes</name><fullname>Nintendo Entertainment System</fullname><path>~/RetroPie/roms/nes</path><extension>.nes .zip</extension><command>runcommand.sh 0 _SYS_ nes %ROM%</command></system></systemList>\n`,
);
writeFileSync(
  gamelistPath,
  `<gameList><game><path>./smb.zip</path><name>Super Mario Bros.</name><favorite>true</favorite></game></gameList>\n`,
);
writeFileSync(join(configDir, "all", "retroarch.cfg"), 'video_smooth = "false"\n');
writeFileSync(join(configDir, "nes", "retroarch.cfg"), 'video_smooth = "true"\n');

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
    clientInfo: { name: "retropie-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "backup_config",
    "get_emulator_config",
    "list_systems",
    "read_gamelist",
    "search_gamelist",
    "update_emulator_config",
    "update_gamelist",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const systems = await callTool("list_systems", { esSystemsPath });
  if (!systems.includes("Systems: 1")) throw new Error("list_systems output missing Systems: 1");

  const read = await callTool("read_gamelist", { gamelistPath });
  if (!read.includes("Games: 1 total")) throw new Error("read_gamelist output missing games");

  const search = await callTool("search_gamelist", { gamelistPath, query: "mario" });
  if (!search.includes("Matches: 1 total")) throw new Error("search_gamelist output missing match");

  const updatedGame = await callTool("update_gamelist", {
    gamelistPath,
    gamePath: "./smb.zip",
    fields: { favorite: "false", playcount: "2" },
  });
  if (!updatedGame.includes("Updated gamelist:")) throw new Error("update_gamelist output missing header");
  const after = readFileSync(gamelistPath, "utf8");
  if (!after.includes("<favorite>false</favorite>") || !after.includes("<playcount>2</playcount>")) {
    throw new Error("gamelist was not updated");
  }

  const config = await callTool("get_emulator_config", { system: "nes", configDir, esSystemsPath });
  if (!config.includes("System: nes") || !config.includes("Command:")) {
    throw new Error("get_emulator_config output missing fields");
  }

  const updatedConfig = await callTool("update_emulator_config", {
    system: "nes",
    configDir,
    settings: { video_smooth: "false" },
  });
  if (!updatedConfig.includes("Updated:")) throw new Error("update_emulator_config output missing header");
  const afterConfig = readFileSync(join(configDir, "nes", "retroarch.cfg"), "utf8");
  if (!afterConfig.includes('video_smooth = "false"')) throw new Error("retroarch.cfg was not updated");

  const backup = await callTool("backup_config", { path: esSystemsPath });
  if (!backup.includes("Backup written:")) throw new Error("backup_config output missing header");

  const bad = await rpc("tools/call", { name: "get_emulator_config", arguments: { system: "snes", configDir } });
  if (!bad.isError) throw new Error("missing system config should return an error result");

  process.stdout.write("smoke ok: 7 tools, systems, gamelist read/search/update, config read/update, backup\n");
  lines.close();
  child.kill();
  cleanup();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
