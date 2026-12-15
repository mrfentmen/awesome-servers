import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LoveClient, LoveError, readDocs, DOC_TOPICS } from "../dist/love.js";

const MAIN_LUA = "function love.load()\n  print('hi')\nend\n";
const CONF_LUA = `function love.conf(t)
  t.identity = "mygame"
  t.version = "11.4"
  t.title = "My Game"
  t.window.width = 800
  t.window.height = 600
  t.window.fullscreen = false
end
`;

function makeDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "love2d-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function makeProject(t, name = "mygame") {
  const root = makeDir(t);
  const projectDir = join(root, name);
  mkdirSync(join(projectDir, "sub"), { recursive: true });
  writeFileSync(join(projectDir, "main.lua"), MAIN_LUA);
  writeFileSync(join(projectDir, "conf.lua"), CONF_LUA);
  writeFileSync(join(projectDir, "sub", "module.lua"), "return {}\n");
  writeFileSync(join(projectDir, "pic.bin"), Buffer.from([1, 2, 3, 4]));
  mkdirSync(join(projectDir, ".git"));
  writeFileSync(join(projectDir, ".git", "config"), "ignored\n");
  return { root, projectDir };
}

test("read_docs serves offline reference topics and rejects unknown ones", async () => {
  assert.equal(DOC_TOPICS.length, 9);
  for (const topic of DOC_TOPICS) {
    const output = await readDocs(topic);
    assert.match(output, new RegExp(`^Love2D docs: ${topic}$`, "m"));
    assert.ok(output.split("\n").length >= 5, `topic ${topic} should have several lines`);
  }
  assert.match(await readDocs("callbacks"), /love\.update\(dt\)/);
  assert.match(await readDocs("packaging"), /main\.lua at its root/);
  await assert.rejects(() => readDocs("nope"), /Unknown topic "nope"\. Allowed topics: audio, callbacks/);
  assert.ok(new LoveError("x") instanceof Error);
});

test("package_love writes a real ZIP archive with main.lua and skips .git", async (t) => {
  const { root, projectDir } = makeProject(t);
  const client = new LoveClient();
  const output = await client.packageLove(projectDir);
  const outPath = `${projectDir}.love`;
  assert.match(output, /^Packed: /m);
  assert.match(output, new RegExp(`^Output: ${outPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Size: \d+ bytes$/m);
  assert.match(output, /^Files: 4$/m);
  assert.ok(existsSync(outPath));
  const zip = readFileSync(outPath);
  assert.equal(zip.subarray(0, 4).toString("hex"), "504b0304");
  assert.ok(zip.includes(Buffer.from("main.lua")));
  assert.ok(zip.includes(Buffer.from("sub/module.lua")));
  assert.ok(!zip.includes(Buffer.from(".git/config")));

  const inspected = await client.inspectProject(outPath);
  assert.match(inspected, /^Type: \.love archive$/m);
  assert.match(inspected, /^main\.lua: yes$/m);
  assert.match(inspected, /^Files: 4$/m);
  assert.match(inspected, /^Lua files: 3$/m);
  assert.match(inspected, /^Total size: \d+ bytes \(uncompressed\)$/m);
  const validated = await client.validateProject(outPath);
  assert.match(validated, /^Valid: /m);
  assert.match(validated, /^Type: \.love archive$/m);
  assert.match(validated, /^main\.lua: present$/m);

  await assert.rejects(() => client.packageLove(projectDir), /Output file already exists/);
  assert.match(await client.packageLove(projectDir, undefined, true), /^Files: 4$/m);

  const custom = join(root, "nested", "out.love");
  const customOutput = await client.packageLove(projectDir, custom);
  assert.match(customOutput, /^Files: 4$/m);
  assert.ok(existsSync(custom));
  await assert.rejects(() => client.packageLove(projectDir, join(root, "nested", "out.love")), /Output file already exists/);

  const noMain = join(root, "nomain");
  mkdirSync(noMain);
  writeFileSync(join(noMain, "readme.txt"), "x");
  await assert.rejects(() => client.packageLove(noMain), /Project must contain main\.lua at its root/);
  await assert.rejects(() => client.packageLove(join(root, "missing")), /projectDir not found/);
  await assert.rejects(() => client.packageLove(" "), /projectDir must be 1 to 4096 characters/);

  symlinkSync(join(projectDir, "main.lua"), join(projectDir, "link.lua"));
  await assert.rejects(() => client.packageLove(projectDir, join(root, "sym.love")), /Symbolic links are not packed: link\.lua/);
});

test("inspect_project reports folder details and conf.lua settings", async (t) => {
  const { projectDir } = makeProject(t);
  const client = new LoveClient();
  const output = await client.inspectProject(projectDir);
  assert.match(output, /^Type: directory$/m);
  assert.match(output, /^main\.lua: yes$/m);
  assert.match(output, /^conf\.lua: yes$/m);
  assert.match(output, /^Files: 4$/m);
  assert.match(output, /^Total size: \d+ bytes$/m);
  assert.match(output, /^Lua files: 3$/m);
  assert.match(output, /^Top level: conf\.lua, main\.lua, pic\.bin, sub\/$/m);
  assert.match(output, /^Identity: mygame$/m);
  assert.match(output, /^Title: My Game$/m);
  assert.match(output, /^Version: 11\.4$/m);
  assert.match(output, /^Window: 800x600$/m);
  assert.match(output, /^Fullscreen: false$/m);

  const bare = join(makeDir(t), "bare");
  mkdirSync(bare);
  writeFileSync(join(bare, "main.lua"), MAIN_LUA);
  const bareOut = await client.inspectProject(bare);
  assert.match(bareOut, /^conf\.lua: no$/m);
  assert.doesNotMatch(bareOut, /^Identity:/m);

  await assert.rejects(() => client.inspectProject(join(bare, "missing")), /projectPath not found/);
  const txt = join(bare, "notes.txt");
  writeFileSync(txt, "x");
  await assert.rejects(() => client.inspectProject(txt), /Unsupported project file/);
});

test("validate_project errors on missing or bad main.lua and warns about conf.lua", async (t) => {
  const { projectDir, root } = makeProject(t);
  const client = new LoveClient();
  const valid = await client.validateProject(projectDir);
  assert.match(valid, /^Valid: /m);
  assert.match(valid, /^Type: directory$/m);
  assert.match(valid, /^main\.lua: present$/m);
  assert.match(valid, /^Warnings \(0\):\n\(none\)$/m);

  const warnDir = join(root, "warn");
  mkdirSync(warnDir);
  writeFileSync(join(warnDir, "main.lua"), MAIN_LUA);
  writeFileSync(join(warnDir, "conf.lua"), "t.identity = 'x'\n");
  const warned = await client.validateProject(warnDir);
  assert.match(warned, /^Warnings \(1\):\n- conf\.lua has no love\.conf function\.$/m);

  const noMain = join(root, "nomain2");
  mkdirSync(noMain);
  writeFileSync(join(noMain, "readme.txt"), "x");
  await assert.rejects(() => client.validateProject(noMain), /Project validation failed: main\.lua not found at the project root/);

  const emptyMain = join(root, "empty");
  mkdirSync(emptyMain);
  writeFileSync(join(emptyMain, "main.lua"), "");
  await assert.rejects(() => client.validateProject(emptyMain), /Project validation failed: main\.lua is empty/);

  const binaryMain = join(root, "binary");
  mkdirSync(binaryMain);
  writeFileSync(join(binaryMain, "main.lua"), Buffer.from([0x66, 0x00, 0x6f]));
  await assert.rejects(() => client.validateProject(binaryMain), /Project validation failed: main\.lua looks like a binary file/);

  const badZip = join(root, "bad.love");
  writeFileSync(badZip, "PK\u0003\u0004garbage");
  await assert.rejects(() => client.validateProject(badZip), /Project validation failed: Could not read \.love archive/);

  const emptyZip = join(root, "empty.love");
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  writeFileSync(emptyZip, eocd);
  await assert.rejects(() => client.validateProject(emptyZip), /Project validation failed: main\.lua not found in \.love archive/);
});

test("run_game runs love with args, captures output, and handles timeouts", async (t) => {
  const { projectDir, root } = makeProject(t);
  const calls = [];
  const client = new LoveClient({
    binary: "love",
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      return { stdout: "hello from love\n", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.runGame(projectDir, ["--fullscreen"], 1000);
  assert.match(output, /^Ran: /m);
  assert.match(output, /^Exit code: 0$/m);
  assert.match(output, /^Status: exited$/m);
  assert.match(output, /^Output:\nhello from love$/m);
  assert.deepEqual(calls[0].args, [projectDir, "--fullscreen"]);
  assert.equal(calls[0].options.cwd, projectDir);
  assert.equal(calls[0].options.timeoutMs, 1000);

  const loveFile = join(root, "game.love");
  writeFileSync(loveFile, "zipdata");
  await client.runGame(loveFile);
  assert.deepEqual(calls[1].args, [loveFile]);
  assert.equal(calls[1].options.cwd, root);
  assert.equal(calls[1].options.timeoutMs, 10000);

  const slow = new LoveClient({
    runner: async () => ({ stdout: "frame\n", stderr: "", exitCode: null, timedOut: true }),
  });
  const stopped = await slow.runGame(projectDir, [], 800);
  assert.match(stopped, /^Exit code: none$/m);
  assert.match(stopped, /^Status: stopped after 800 ms timeout$/m);
  assert.match(stopped, /^Output:\nframe$/m);

  const failing = new LoveClient({
    runner: async () => ({ stdout: "Error: main.lua:1: bad syntax", stderr: "", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.runGame(projectDir), /love exited with code 1: Error: main\.lua:1: bad syntax/);

  const notLove = join(root, "game.txt");
  writeFileSync(notLove, "x");
  await assert.rejects(() => client.runGame(notLove), /gamePath must be a folder or a \.love file/);
  await assert.rejects(() => client.runGame(join(root, "missing")), /gamePath not found/);
  await assert.rejects(() => client.runGame(projectDir, Array.from({ length: 21 }, () => "a")), /args must contain 20 items or fewer/);
  await assert.rejects(() => client.runGame(projectDir, ["x".repeat(201)]), /Each argument must be 200 characters or fewer/);
  await assert.rejects(() => client.runGame(projectDir, ["a\nb"]), /Arguments must not contain control characters/);
  await assert.rejects(() => client.runGame(projectDir, [], 50), /timeoutMs must be an integer from 100 to 60000/);
  const enoent = new LoveClient({
    runner: async () => {
      throw new Error("spawn love ENOENT");
    },
  });
  await assert.rejects(() => enoent.runGame(projectDir), /Could not run "love": spawn love ENOENT/);
});
