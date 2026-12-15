import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ScummvmClient, ScummvmError } from "../dist/scummvm.js";

const CONFIG_TEXT = `[scummvm]
fullscreen=false
music_driver=auto

# a comment
[monkey]
path=/games/monkey
description=Monkey Island
savepath=/saves
`;

function makeDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "scummvm-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function makeClient(responses = []) {
  const calls = [];
  const runner = async (command, args, options) => {
    calls.push({ command, args, options });
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return { stdout: "", stderr: "", exitCode: 0, timedOut: false, ...(next ?? {}) };
  };
  return { client: new ScummvmClient({ binary: "scummvm", runner }), calls };
}

test("gets version and audio devices from scummvm", async (t) => {
  const { client, calls } = makeClient([
    { stdout: "ScummVM 2.8.1 (Dec 2023)\n" },
    { stdout: "alsa\npulse\n" },
  ]);
  assert.equal(await client.getVersion(), "Version:\nScummVM 2.8.1 (Dec 2023)");
  assert.deepEqual(calls[0].args, ["--version"]);
  assert.equal(await client.listAudioDevices(), "Audio devices:\nalsa\npulse");
  assert.deepEqual(calls[1].args, ["--list-audio-devices"]);

  const empty = makeClient([{ stdout: "", stderr: "" }, { stdout: "", stderr: "" }]);
  assert.equal(await empty.client.getVersion(), "Version:\n(no output)");
  assert.equal(await empty.client.listAudioDevices(), "Audio devices:\n(no output)");

  const failing = makeClient([{ stdout: "", stderr: "boom", exitCode: 1 }]);
  await assert.rejects(() => failing.client.getVersion(), /scummvm exited with code 1: boom/);
  const slow = new ScummvmClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: null, timedOut: true }) });
  await assert.rejects(() => slow.getVersion(), /scummvm timed out/);
  const enoent = new ScummvmClient({
    runner: async () => {
      throw new Error("spawn scummvm ENOENT");
    },
  });
  await assert.rejects(() => enoent.getVersion(), /Could not run "scummvm": spawn scummvm ENOENT/);
});

test("detects games in a folder with --path and --detect", async (t) => {
  const dir = makeDir(t);
  const gameDir = join(dir, "games");
  mkdirSync(gameDir);
  const detectLine = "Game: monkey (ScummVM Monkey Island)\n";
  const { client, calls } = makeClient([{ stdout: detectLine }, { stdout: detectLine }, { stdout: "" }]);
  const output = await client.detectGames(gameDir);
  assert.match(output, new RegExp(`^Detected in: ${gameDir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Game: monkey \(ScummVM Monkey Island\)$/m);
  assert.deepEqual(calls[0].args, [`--path=${gameDir}`, "--detect"]);

  const filtered = await client.detectGames(gameDir, "monkey");
  assert.match(filtered, /^Target game: monkey$/m);
  assert.deepEqual(calls[1].args, [`--path=${gameDir}`, "--detect", "--game=monkey"]);

  const none = await client.detectGames(gameDir);
  assert.match(none, /^No games detected\.$/m);

  await assert.rejects(() => client.detectGames(gameDir, "bad;id"), /gameId must be 1 to 64/);
  await assert.rejects(() => client.detectGames(join(dir, "missing")), /path not found/);
  const filePath = join(dir, "file.txt");
  writeFileSync(filePath, "x");
  await assert.rejects(() => client.detectGames(filePath), /path is not a directory/);

  const failing = makeClient([{ stdout: "", stderr: "detect failed", exitCode: 2 }]);
  await assert.rejects(() => failing.client.detectGames(gameDir), /scummvm exited with code 2: detect failed/);
});

test("launches games detached with game ID or auto-detect", async (t) => {
  const dir = makeDir(t);
  const gameDir = join(dir, "games");
  mkdirSync(gameDir);
  const configPath = join(dir, "scummvm.ini");
  writeFileSync(configPath, CONFIG_TEXT);
  const spawns = [];
  const client = new ScummvmClient({
    binary: "scummvm",
    spawner: async (command, args, cwd) => {
      spawns.push({ command, args, cwd });
      return { pid: 4242 };
    },
  });

  const byId = await client.launchGame({ path: gameDir, gameId: "monkey", configPath });
  assert.match(byId, /^Launched: monkey$/m);
  assert.match(byId, new RegExp(`^Path: ${gameDir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(byId, /^Config: .*scummvm\.ini$/m);
  assert.match(byId, /^PID: 4242$/m);
  assert.deepEqual(spawns[0].args, [`--config=${configPath}`, `--path=${gameDir}`, "monkey"]);
  assert.equal(spawns[0].cwd, gameDir);
  assert.equal(spawns[0].command, "scummvm");

  const auto = await client.launchGame({ path: gameDir, autoDetect: true });
  assert.match(auto, /^Launched: auto-detect$/m);
  assert.match(auto, /^Config: \(default\)$/m);
  assert.deepEqual(spawns[1].args, [`--path=${gameDir}`, "--auto-detect"]);
  assert.equal(spawns[1].cwd, gameDir);

  await assert.rejects(
    () => client.launchGame({ path: gameDir, gameId: "monkey", autoDetect: true }),
    /Provide either gameId or autoDetect true, not both/,
  );
  await assert.rejects(() => client.launchGame({ path: gameDir }), /Provide gameId or set autoDetect true/);
  await assert.rejects(() => client.launchGame({ gameId: "bad id" }), /gameId must be 1 to 64/);
  await assert.rejects(() => client.launchGame({ gameId: "monkey", configPath: join(dir, "missing.ini") }), /configPath not found/);
  await assert.rejects(() => client.launchGame({ gameId: "monkey", path: join(dir, "missing") }), /path not found/);

  const failing = new ScummvmClient({
    spawner: async () => {
      throw new Error("spawn scummvm ENOENT");
    },
  });
  await assert.rejects(() => failing.launchGame({ gameId: "monkey" }), /Could not launch "scummvm": spawn scummvm ENOENT/);
});

test("reads ScummVM ini config sections and settings", async (t) => {
  const dir = makeDir(t);
  const configPath = join(dir, "scummvm.ini");
  writeFileSync(configPath, CONFIG_TEXT);
  const { client } = makeClient();
  const output = await client.readConfig(configPath);
  assert.match(output, new RegExp(`^Config: ${configPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Sections \(2\):$/m);
  assert.match(output, /^\[scummvm\]\n  fullscreen = false\n  music_driver = auto$/m);
  assert.match(output, /^\[monkey\]\n  path = \/games\/monkey\n  description = Monkey Island\n  savepath = \/saves$/m);
  assert.doesNotMatch(output, /a comment/);

  const emptyPath = join(dir, "empty.ini");
  writeFileSync(emptyPath, "; nothing\n");
  assert.match(await client.readConfig(emptyPath), /^Sections \(0\): \(none\)$/m);
  await assert.rejects(() => client.readConfig(join(dir, "missing.ini")), /configPath not found/);
  await assert.rejects(() => client.readConfig(dir), /configPath is not a file/);
});

test("sets config values, keeps other sections, and makes a backup", async (t) => {
  const dir = makeDir(t);
  const configPath = join(dir, "scummvm.ini");
  writeFileSync(configPath, CONFIG_TEXT);
  const { client } = makeClient();

  const output = await client.setConfig(configPath, "monkey", {
    fullscreen: "true",
    description: "Updated Island",
  });
  assert.match(output, /^Updated: .*scummvm\.ini$/m);
  assert.match(output, /^Section: monkey$/m);
  assert.match(output, /^Settings set: fullscreen, description$/m);
  const backupMatch = /^Backup: (.+\.bak\.\d+)$/m.exec(output);
  assert.ok(backupMatch, "expected backup path");
  assert.equal(readFileSync(backupMatch[1], "utf8"), CONFIG_TEXT);
  const updated = readFileSync(configPath, "utf8");
  assert.match(updated, /^\[scummvm\]\nfullscreen=false\nmusic_driver=auto$/m);
  assert.match(updated, /\[monkey\]\npath=\/games\/monkey\ndescription=Updated Island\nsavepath=\/saves\nfullscreen=true/);
  const reread = await client.readConfig(configPath);
  assert.match(reread, /fullscreen = true/);
  assert.match(reread, /description = Updated Island/);

  const added = await client.setConfig(configPath, "newgame", { path: "/games/new", fullscreen: "true" });
  assert.match(added, /^Section: newgame$/m);
  const withNew = readFileSync(configPath, "utf8");
  assert.match(withNew, /\n\n\[newgame\]\npath=\/games\/new\nfullscreen=true\n$/);

  const freshPath = join(dir, "newdir", "fresh.ini");
  const fresh = await client.setConfig(freshPath, "scummvm", { fullscreen: "true" });
  assert.match(fresh, /^Backup: \(no previous file\)$/m);
  assert.equal(readFileSync(freshPath, "utf8"), "[scummvm]\nfullscreen=true\n");
  assert.equal(readdirSync(dir).filter((name) => name.startsWith("scummvm.ini.bak.")).length, 2);

  await assert.rejects(() => client.setConfig(configPath, "scummvm", {}), /settings must contain at least one key/);
  await assert.rejects(() => client.setConfig(configPath, "bad]section", { a: "b" }), /section must be 1 to 64/);
  await assert.rejects(() => client.setConfig(configPath, "scummvm", { "bad key!": "x" }), /Setting name "bad key!" must use 1 to 80/);
  await assert.rejects(() => client.setConfig(configPath, "scummvm", { fullscreen: "a\nb" }), /must be one line of 1000/);
  await assert.rejects(() => client.setConfig(configPath, "scummvm", { fullscreen: "x".repeat(1001) }), /must be one line of 1000/);
  await assert.rejects(() => client.setConfig(" ", "scummvm", { fullscreen: "true" }), /configPath must be 1 to 4096 characters/);
  assert.ok(existsSync(configPath));
  assert.ok(new ScummvmError("x") instanceof Error);
});
