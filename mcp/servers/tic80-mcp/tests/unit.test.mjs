import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { TicClient, TicError, inspectCartFile } from "../dist/tic80.js";

function makeDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "tic80-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function scriptOf(args) {
  const index = args.indexOf("--cmd");
  return index >= 0 ? args[index + 1] : undefined;
}

function makeWriter(calls) {
  return new TicClient({
    binary: "tic80",
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      const script = scriptOf(args);
      const save = / & save (.+) & exit$/.exec(script ?? "");
      if (save !== null) writeFileSync(save[1], "TICDATA");
      const exp = / & export \S+ ([^ ]+)(?: .*)? & exit$/.exec(script ?? "");
      if (exp !== null) writeFileSync(exp[1], "EXPORT");
      return { stdout: "ok", stderr: "", exitCode: 0, timedOut: false };
    },
  });
}

test("new_cart creates a cart with new and save console commands", async (t) => {
  const dir = makeDir(t);
  const calls = [];
  const client = makeWriter(calls);
  const out = join(dir, "nested", "game.tic");
  const output = await client.newCart(out);
  assert.match(output, /^Created: .*game\.tic$/m);
  assert.match(output, /^Language: default$/m);
  assert.match(output, /^Size: 7 bytes$/m);
  assert.match(output, /^Messages:\nok$/m);
  assert.equal(scriptOf(calls[0].args), `new & save ${out} & exit`);
  assert.deepEqual(calls[0].args.slice(0, 5), ["--cli", "--skip", "--fs", dirname(out), "--cmd"]);
  assert.equal(calls[0].options.cwd, dirname(out));
  assert.ok(existsSync(out));

  const fennelOut = join(dir, "fennel.png");
  const fennel = await client.newCart(fennelOut, "fennel");
  assert.match(fennel, /^Language: fennel$/m);
  assert.equal(scriptOf(calls[1].args), `new fennel & save ${fennelOut} & exit`);

  const before = calls.length;
  await assert.rejects(() => client.newCart(out), /Output file already exists/);
  assert.equal(calls.length, before);
  assert.match(await client.newCart(out, undefined, true), /^Created: .*game\.tic$/m);
  assert.equal(calls.length, before + 1);

  await assert.rejects(() => client.newCart(join(dir, "game.txt")), /outputPath must end with \.tic or \.png/);
  await assert.rejects(() => client.newCart(join(dir, "game.tic"), "cobol"), /language must be one of: lua, moon/);
  await assert.rejects(() => client.newCart(join(dir, "a&b.tic")), /outputPath must not contain "&"/);
  await assert.rejects(() => client.newCart(" "), /outputPath must be 1 to 4096 characters/);
});

test("new_cart reports failures and missing output", async (t) => {
  const dir = makeDir(t);
  const out = join(dir, "game.tic");
  const failing = new TicClient({
    runner: async () => ({ stdout: "", stderr: "save failed", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.newCart(out), /tic80 exited with code 1: save failed/);
  const slow = new TicClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: null, timedOut: true }) });
  await assert.rejects(() => slow.newCart(out), /tic80 timed out/);
  const lazy = new TicClient({ runner: async () => ({ stdout: "nothing", stderr: "", exitCode: 0, timedOut: false }) });
  await assert.rejects(() => lazy.newCart(out), /did not write/);
  const enoent = new TicClient({
    runner: async () => {
      throw new Error("spawn tic80 ENOENT");
    },
  });
  await assert.rejects(() => enoent.newCart(out), /Could not run "tic80": spawn tic80 ENOENT/);
});

test("exports html, native, sprites, and sound with the right console commands", async (t) => {
  const dir = makeDir(t);
  const cart = join(dir, "game.tic");
  writeFileSync(cart, Buffer.from([0, 1, 2, 3]));
  const calls = [];
  const client = makeWriter(calls);

  const htmlOut = join(dir, "out", "game.html");
  const html = await client.exportHtml(cart, htmlOut);
  assert.match(html, /^Exported: .*game\.tic$/m);
  assert.match(html, /^Format: html$/m);
  assert.match(html, /^Output: .*game\.html$/m);
  assert.match(html, /^Size: 6 bytes$/m);
  assert.equal(scriptOf(calls[0].args), `load ${cart} & export html ${htmlOut} & exit`);
  assert.equal(calls[0].options.cwd, dir);
  assert.ok(existsSync(htmlOut));

  await assert.rejects(() => client.exportHtml(cart, htmlOut), /Output file already exists/);
  await assert.rejects(() => client.exportHtml(cart, join(dir, "x&y.html")), /outputPath must not contain "&"/);
  await assert.rejects(() => client.exportHtml(join(dir, "missing.tic"), join(dir, "x.html")), /cartPath not found/);

  const nativeOut = join(dir, "game.bin");
  const native = await client.exportNative(cart, nativeOut);
  assert.match(native, /^Format: native binary$/m);
  assert.equal(scriptOf(calls[1].args), `load ${cart} & export binary ${nativeOut} & exit`);
  const linuxOut = join(dir, "game-linux");
  await client.exportNative(cart, linuxOut, "linux");
  assert.equal(scriptOf(calls[2].args), `load ${cart} & export linux ${linuxOut} & exit`);
  await assert.rejects(() => client.exportNative(cart, join(dir, "x.bin"), "amiga"), /target must be one of: win, linux/);

  const spritesOut = join(dir, "sprites.gif");
  await client.exportSprites(cart, spritesOut);
  assert.equal(scriptOf(calls[3].args), `load ${cart} & export sprites ${spritesOut} & exit`);
  const sprites2 = join(dir, "sprites2.gif");
  const spriteResult = await client.exportSprites(cart, sprites2, { bank: 2, vbank: 1, overwrite: true });
  assert.match(spriteResult, /^Format: sprites$/m);
  assert.equal(scriptOf(calls[4].args), `load ${cart} & export sprites ${sprites2} bank=2 vbank=1 & exit`);
  await assert.rejects(() => client.exportSprites(cart, join(dir, "s3.gif"), { bank: 8 }), /bank must be an integer from 0 to 7/);
  await assert.rejects(() => client.exportSprites(cart, join(dir, "s3.gif"), { vbank: 2 }), /vbank must be an integer from 0 to 1/);

  const sfxOut = join(dir, "sound.wav");
  await client.exportSound(cart, sfxOut);
  assert.equal(scriptOf(calls[5].args), `load ${cart} & export sfx ${sfxOut} id=0 & exit`);
  const musicOut = join(dir, "music.wav");
  const music = await client.exportSound(cart, musicOut, { kind: "music", id: 5 });
  assert.match(music, /^Format: sound music$/m);
  assert.equal(scriptOf(calls[6].args), `load ${cart} & export music ${musicOut} id=5 & exit`);
  await assert.rejects(() => client.exportSound(cart, join(dir, "m.wav"), { kind: "music", id: 8 }), /id must be an integer from 0 to 7 for music/);
  await assert.rejects(() => client.exportSound(cart, join(dir, "m.wav"), { id: 64 }), /id must be an integer from 0 to 63 for sfx/);
  await assert.rejects(() => client.exportSound(cart, join(dir, "m.wav"), { kind: "voice" }), /kind must be "sfx" or "music"/);
  await assert.rejects(() => client.exportSound(cart, sfxOut), /Output file already exists/);

  const lazy = new TicClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: 0, timedOut: false }) });
  await assert.rejects(() => lazy.exportHtml(cart, join(dir, "lazy.html")), /did not write/);
  const failing = new TicClient({
    runner: async () => ({ stdout: "", stderr: "export failed", exitCode: 2, timedOut: false }),
  });
  await assert.rejects(() => failing.exportSprites(cart, join(dir, "fail.gif")), /tic80 exited with code 2: export failed/);
});

test("run_cart runs in console mode, returns output, and handles timeouts", async (t) => {
  const dir = makeDir(t);
  const cart = join(dir, "game.tic");
  writeFileSync(cart, Buffer.from([0, 1, 2, 3]));
  const calls = [];
  const client = new TicClient({
    binary: "tic80",
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      return { stdout: "trace: hello\n", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.runCart(cart);
  assert.match(output, /^Ran: .*game\.tic$/m);
  assert.match(output, /^Exit code: 0$/m);
  assert.match(output, /^Status: exited$/m);
  assert.match(output, /^Output:\ntrace: hello$/m);
  assert.deepEqual(calls[0].args, [cart, "--cli", "--skip", "--fs", dir]);
  assert.equal(calls[0].options.cwd, dir);
  assert.equal(calls[0].options.timeoutMs, 5000);

  const slow = new TicClient({
    runner: async () => ({ stdout: "frame 1\nframe 2\n", stderr: "", exitCode: null, timedOut: true }),
  });
  const stopped = await slow.runCart(cart, 800);
  assert.match(stopped, /^Exit code: none$/m);
  assert.match(stopped, /^Status: stopped after 800 ms timeout$/m);
  assert.match(stopped, /^Output:\nframe 1\nframe 2$/m);

  const failing = new TicClient({
    runner: async () => ({ stdout: "", stderr: "bad cart", exitCode: 3, timedOut: false }),
  });
  await assert.rejects(() => failing.runCart(cart), /tic80 exited with code 3: bad cart/);
  await assert.rejects(() => client.runCart(cart, 50), /timeoutMs must be an integer from 100 to 60000/);
  await assert.rejects(() => client.runCart(join(dir, "missing.tic")), /cartPath not found/);
  await assert.rejects(() => client.runCart(dir), /cartPath is not a file/);
});

test("inspect_cart reads text, binary, and PNG cartridges without tic80", async (t) => {
  const dir = makeDir(t);
  const lua = join(dir, "game.lua");
  writeFileSync(lua, 'function TIC()\n cls(0)\n print("hi",10,10)\nend\n');
  const luaOut = await inspectCartFile(lua);
  assert.match(luaOut, /^Cart: .*game\.lua$/m);
  assert.match(luaOut, /^Kind: Text cartridge \(game\.lua\)$/m);
  assert.match(luaOut, /^Size: \d+ bytes$/m);
  assert.match(luaOut, /^SHA-256: [0-9a-f]{64}$/m);
  assert.match(luaOut, /^Language: lua$/m);
  assert.match(luaOut, /^Lines: 4$/m);
  assert.match(luaOut, /^Words: 5$/m);
  assert.match(luaOut, /^TIC function: yes$/m);
  assert.equal(luaOut.match(/^Cart:/gm)?.length, 1);

  const plain = join(dir, "plain.js");
  writeFileSync(plain, "// nothing\n");
  const plainOut = await inspectCartFile(plain);
  assert.match(plainOut, /^Language: javascript$/m);
  assert.match(plainOut, /^TIC function: no$/m);

  const binary = join(dir, "game.tic");
  writeFileSync(binary, Buffer.from([0, 1, 0, 255]));
  const binOut = await inspectCartFile(binary);
  assert.match(binOut, /^Kind: Binary TIC cartridge$/m);
  assert.match(binOut, /^Size: 4 bytes$/m);
  assert.match(binOut, /^First byte: 0$/m);

  const png = join(dir, "cart.png");
  writeFileSync(png, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("data")]));
  const pngOut = await inspectCartFile(png);
  assert.match(pngOut, /^Kind: PNG cartridge$/m);
  assert.match(pngOut, /^PNG signature: valid$/m);
  const badPng = join(dir, "bad.png");
  writeFileSync(badPng, "not png");
  assert.match(await inspectCartFile(badPng), /^PNG signature: invalid$/m);

  const other = join(dir, "notes.txt");
  writeFileSync(other, "hello");
  assert.match(await inspectCartFile(other), /^Kind: Text file$/m);

  const empty = join(dir, "empty.tic");
  writeFileSync(empty, "");
  await assert.rejects(() => inspectCartFile(empty), /Cart file is empty/);
  await assert.rejects(() => inspectCartFile(join(dir, "missing.tic")), /cartPath not found/);
  assert.ok(new TicError("x") instanceof Error);
});
