import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { YarnClient, YarnError, listNodes } from "../dist/yarn.js";

const STORY = `title: Start
tags: intro greeting
---
Narrator: Hello there.
<<jump Next>>
===
title: Next
---
Narrator: Done.
===
`;

function makeDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "yarnspinner-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const storyPath = join(dir, "story.yarn");
  writeFileSync(storyPath, STORY);
  return { dir, storyPath };
}

function parseFlag(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

test("lists Yarn nodes without ysc", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const output = await listNodes([storyPath]);
  assert.match(output, /^Files: 1$/m);
  assert.match(output, /^Nodes \(2\):$/m);
  assert.match(output, /^1\. Start \(story\.yarn line 1\) \| tags: intro greeting \| content lines: 2$/m);
  assert.match(output, /^2\. Next \(story\.yarn line 7\) \| content lines: 1$/m);

  const empty = join(dir, "empty.yarn");
  writeFileSync(empty, "just some text\n");
  await assert.rejects(() => listNodes([empty]), /No Yarn nodes found/);
  await assert.rejects(() => listNodes([]), /files must contain at least one/);
  await assert.rejects(() => listNodes([join(dir, "missing.yarn")]), /files not found/);
  await assert.rejects(() => listNodes([dir]), /files is not a file/);
  await assert.rejects(() => listNodes(Array.from({ length: 51 }, () => storyPath)), /files must contain 50 paths or fewer/);
});

test("compiles yarn files into a program, strings CSV, and metadata CSV", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const calls = [];
  const writer = new YarnClient({
    binary: "ysc",
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      const outDir = parseFlag(args, "--output-directory");
      const name = parseFlag(args, "--output-name");
      writeFileSync(join(outDir, `${name}.yarnc`), "PROG");
      writeFileSync(join(outDir, `${name}-Lines.csv`), "id,text\n");
      writeFileSync(join(outDir, `${name}-Metadata.csv`), "id,meta\n");
      return { stdout: "Compiled OK", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await writer.compileYarn([storyPath]);
  assert.match(output, /^Compiled: 1 file\(s\)$/m);
  assert.match(output, new RegExp(`^Output directory: ${dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Program: .*story\.yarnc \(4 bytes\)$/m);
  assert.match(output, /^Strings: .*story-Lines\.csv \(8 bytes\)$/m);
  assert.match(output, /^Metadata: .*story-Metadata\.csv \(8 bytes\)$/m);
  assert.match(output, /^Messages:\nCompiled OK$/m);
  assert.deepEqual(calls[0].args, ["compile", "--output-directory", dir, "--output-name", "story", storyPath]);
  assert.equal(calls[0].options.cwd, dir);

  const before = calls.length;
  await assert.rejects(() => writer.compileYarn([storyPath]), /Output file already exists/);
  assert.equal(calls.length, before);
  assert.match(await writer.compileYarn([storyPath], undefined, undefined, true), /^Compiled: 1 file\(s\)$/m);

  const customDir = join(dir, "out");
  const custom = await writer.compileYarn([storyPath], customDir, "custom", false);
  assert.match(custom, /^Output directory: .*out$/m);
  assert.ok(existsSync(join(customDir, "custom.yarnc")));

  await assert.rejects(() => writer.compileYarn([storyPath], customDir, "custom"), /Output file already exists/);
  await assert.rejects(() => writer.compileYarn([storyPath], customDir, "a/b"), /outputName must use 1 to 80/);
  await assert.rejects(() => writer.compileYarn([storyPath], " "), /outputDirectory must be 1 to 4096 characters/);
});

test("compiles several files with the default Output name and reports failures", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const second = join(dir, "second.yarn");
  writeFileSync(second, "title: Other\n---\nHi\n===\n");
  const calls = [];
  const client = new YarnClient({
    runner: async (_command, args) => {
      calls.push(args);
      const outDir = parseFlag(args, "--output-directory");
      const name = parseFlag(args, "--output-name");
      writeFileSync(join(outDir, `${name}.yarnc`), "PROG");
      return { stdout: "", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.compileYarn([storyPath, second]);
  assert.match(output, /^Compiled: 2 file\(s\)$/m);
  assert.match(output, /^Program: .*Output\.yarnc \(4 bytes\)$/m);
  assert.match(output, /^Strings: .*Output-Lines\.csv \(not created\)$/m);
  assert.equal(parseFlag(calls[0], "--output-name"), "Output");

  const failing = new YarnClient({
    runner: async () => ({ stdout: "", stderr: "ERROR: story.yarn(3): bad", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.compileYarn([storyPath]), /ysc exited with code 1: ERROR: story\.yarn\(3\): bad/);
  const slow = new YarnClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: null, timedOut: true }) });
  await assert.rejects(() => slow.compileYarn([storyPath]), /ysc timed out/);
  const lazy = new YarnClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: 0, timedOut: false }) });
  await assert.rejects(() => lazy.compileYarn([storyPath]), /did not write/);
  const enoent = new YarnClient({
    runner: async () => {
      throw new Error("spawn ysc ENOENT");
    },
  });
  await assert.rejects(() => enoent.compileYarn([storyPath]), /Could not run "ysc": spawn ysc ENOENT/);
  await assert.rejects(() => client.compileYarn([join(dir, "missing.yarn")]), /files not found/);
});

test("runs yarn non-interactively and checks options", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const calls = [];
  const client = new YarnClient({
    binary: "ysc",
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      return { stdout: "Narrator: Hello from yarn\n", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.runYarn([storyPath], { inputs: ["1"], timeoutMs: 5000 });
  assert.match(output, /^Ran: 1 file\(s\)$/m);
  assert.match(output, /^Start node: Start$/m);
  assert.match(output, /^Exit code: 0$/m);
  assert.match(output, /^Output:\nNarrator: Hello from yarn$/m);
  assert.deepEqual(calls[0].args, ["run", "--auto-advance", storyPath]);
  assert.equal(calls[0].options.input, "1\n");
  assert.equal(calls[0].options.timeoutMs, 5000);
  assert.equal(calls[0].options.cwd, dir);

  const custom = makeClient();
  await custom.client.runYarn([storyPath], { startNode: "Next", autoAdvance: false, inputs: ["", "2"] });
  assert.deepEqual(custom.calls[0].args, ["run", "--start-node", "Next", storyPath]);
  assert.equal(custom.calls[0].options.input, "\n2\n");
  assert.equal(custom.calls[0].options.timeoutMs, 30000);

  const noAuto = makeClient();
  const noAutoOut = await noAuto.client.runYarn([storyPath], { autoAdvance: false });
  assert.deepEqual(noAuto.calls[0].args, ["run", storyPath]);
  assert.equal(noAuto.calls[0].options.input, "");
  assert.match(noAutoOut, /^Start node: Start$/m);

  const withErr = new YarnClient({
    runner: async () => ({ stdout: "Hi\n", stderr: "warning line", exitCode: 0, timedOut: false }),
  });
  assert.match(await withErr.runYarn([storyPath]), /^Messages:\nwarning line$/m);

  await assert.rejects(() => client.runYarn([storyPath], { startNode: "bad;node" }), /startNode must be 1 to 100/);
  await assert.rejects(() => client.runYarn([storyPath], { inputs: Array.from({ length: 51 }, () => "1") }), /inputs must contain 50 items or fewer/);
  await assert.rejects(() => client.runYarn([storyPath], { inputs: ["x".repeat(201)] }), /Each input must be 200 characters or fewer/);
  await assert.rejects(() => client.runYarn([storyPath], { inputs: ["a\tb"] }), /Inputs must not contain control characters/);
  await assert.rejects(() => client.runYarn([storyPath], { timeoutMs: 50 }), /timeoutMs must be an integer from 100 to 600000/);
  const failing = new YarnClient({
    runner: async () => ({ stdout: "boom", stderr: "ERROR: bad", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.runYarn([storyPath]), /ysc exited with code 1: boom\nERROR: bad/);
});

function makeClient() {
  const calls = [];
  const client = new YarnClient({
    binary: "ysc",
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      return { stdout: "ok", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  return { client, calls };
}

test("validates a project through a temporary output folder", async (t) => {
  const { storyPath } = makeDir(t);
  let seenArgs;
  let tempExisted = false;
  const client = new YarnClient({
    runner: async (_command, args) => {
      seenArgs = args;
      tempExisted = existsSync(args[2]);
      return { stdout: "OK", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.validateProject([storyPath]);
  assert.match(output, new RegExp(`^Valid: ${storyPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Exit code: 0$/m);
  assert.match(output, /^Messages:\nOK$/m);
  assert.equal(seenArgs[0], "compile");
  assert.equal(seenArgs[1], "--output-directory");
  assert.equal(seenArgs[3], "--output-name");
  assert.equal(seenArgs[4], "check");
  assert.equal(seenArgs[5], storyPath);
  assert.equal(tempExisted, true);
  assert.equal(existsSync(seenArgs[2]), false);

  const failing = new YarnClient({
    runner: async () => ({ stdout: "", stderr: "ERROR: line 3", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.validateProject([storyPath]), /Yarn validation failed: ERROR: line 3/);
  const slow = new YarnClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: null, timedOut: true }) });
  await assert.rejects(() => slow.validateProject([storyPath]), /ysc timed out/);
  await assert.rejects(() => client.validateProject([join(storyPath, "..", "nope.yarn")]), /files not found/);
});

test("extracts dialogue lines to CSV with columns and default name", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const out = join(dir, "nested", "lines.csv");
  const calls = [];
  const client = new YarnClient({
    binary: "ysc",
    runner: async (command, args) => {
      calls.push(args);
      const target = parseFlag(args, "--output");
      writeFileSync(target, "character,text,id\nNarrator,Hello there.,line:1\n");
      return { stdout: "Extracted OK", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.extractLines([storyPath], out);
  assert.match(output, /^Extracted: 1 file\(s\)$/m);
  assert.match(output, /^Output: .*lines\.csv$/m);
  assert.match(output, /^Size: \d+ bytes$/m);
  assert.match(output, /^Messages:\nExtracted OK$/m);
  assert.deepEqual(calls[0], ["extract", storyPath, "--format", "csv", "--output", out]);
  assert.ok(existsSync(out));

  const next = join(dir, "lines2.csv");
  await client.extractLines([storyPath], next, { columns: ["character", "text", "id"], defaultName: "Narrator" });
  const args = calls[1];
  assert.deepEqual(args.slice(args.indexOf("--columns"), args.indexOf("--columns") + 4), ["--columns", "character", "text", "id"]);
  assert.deepEqual(args.slice(args.indexOf("--default-name"), args.indexOf("--default-name") + 2), ["--default-name", "Narrator"]);

  await assert.rejects(() => client.extractLines([storyPath], out), /Output file already exists/);
  assert.match(await client.extractLines([storyPath], out, { overwrite: true }), /^Extracted: 1 file\(s\)$/m);
  await assert.rejects(() => client.extractLines([storyPath], join(dir, "x.csv"), { columns: ["text", "character"] }), /columns must include "text" and "id"/);
  await assert.rejects(() => client.extractLines([storyPath], join(dir, "x.csv"), { columns: ["bad!"] }), /columns must be 1 to 12 names/);
  await assert.rejects(() => client.extractLines([storyPath], join(dir, "x.csv"), { columns: Array.from({ length: 13 }, () => "text") }), /columns must be 1 to 12 names/);
  await assert.rejects(() => client.extractLines([storyPath], join(dir, "x.csv"), { defaultName: "x".repeat(101) }), /defaultName must be 1 to 100/);
  await assert.rejects(() => client.extractLines([storyPath], " "), /outputPath must be 1 to 4096 characters/);

  const failing = new YarnClient({
    runner: async () => ({ stdout: "", stderr: "ERROR: bad yarn", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.extractLines([storyPath], join(dir, "fail.csv")), /ysc exited with code 1: ERROR: bad yarn/);
  const lazy = new YarnClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: 0, timedOut: false }) });
  await assert.rejects(() => lazy.extractLines([storyPath], join(dir, "lazy.csv")), /did not write/);
  assert.ok(new YarnError("x") instanceof Error);
});
