import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { InkleClient, InkleError, inspectStory } from "../dist/inkle.js";

const STORY = `// header comment
INCLUDE utils.ink
VAR score = 0
LIST moods = happy, sad
CONST MAX_SCORE = 10
=== start ===
Hello there, {score}!
    * [Go left] -> left_knot
    * [Go right]
        -> right_knot
= left_knot
You went left. TODO check typo
-> END
=== right_knot ===
You went right.
-> END
`;

function makeClient(responses) {
  const calls = [];
  const runner = async (command, args, options) => {
    calls.push({ command, args, options });
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return { stdout: "", stderr: "", exitCode: 0, timedOut: false, ...(next ?? {}) };
  };
  return { client: new InkleClient({ binary: "inklecate", runner }), calls };
}

function makeDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "inkle-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const storyPath = join(dir, "story.ink");
  writeFileSync(storyPath, STORY);
  return { dir, storyPath };
}

test("inspects ink source for structure and counts", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const output = await inspectStory(storyPath);
  assert.match(output, /^Story: .*story\.ink$/m);
  assert.match(output, /^Lines: 16 \| Words: 52$/m);
  assert.match(output, /^Knots \(2\): start \(line 6\), right_knot \(line 14\)$/m);
  assert.match(output, /^Stitches \(1\): left_knot \(line 11\)$/m);
  assert.match(output, /^Includes \(1\): utils\.ink$/m);
  assert.match(output, /^Variables \(1\): score$/m);
  assert.match(output, /^Lists \(1\): moods$/m);
  assert.match(output, /^Constants \(1\): MAX_SCORE$/m);
  assert.match(output, /^TODOs \(1\): line 12$/m);

  const empty = join(dir, "empty.ink");
  writeFileSync(empty, "   \n");
  await assert.rejects(() => inspectStory(empty), /Story file is empty/);
  await assert.rejects(() => inspectStory(join(dir, "missing.ink")), /storyPath not found/);
  await assert.rejects(() => inspectStory(dir), /storyPath is not a file/);
});

test("compiles a story with inklecate and checks the output file", async (t) => {
  const { storyPath, dir } = makeDir(t);
  const calls = [];
  const compileDir = mkdtempSync(join(tmpdir(), "inkle-compile-"));
  t.after(() => rmSync(compileDir, { recursive: true, force: true }));
  const outputPath = join(compileDir, "out.json");
  const writingRunner = async (command, args, options) => {
    calls.push({ command, args, options });
    writeFileSync(args[1], '{"inkVersion":21}');
    return { stdout: "Compiled OK", stderr: "", exitCode: 0, timedOut: false };
  };
  const writer = new InkleClient({ binary: "inklecate", runner: writingRunner });
  const output = await writer.compileStory(storyPath, outputPath);
  assert.match(output, /^Compiled: /m);
  assert.match(output, new RegExp(`^Output: .*out\\.json$`, "m"));
  assert.match(output, /^Size: 17 bytes$/m);
  assert.match(output, /^Messages:\nCompiled OK$/m);
  assert.deepEqual(calls[0].args, ["-o", outputPath, storyPath]);
  assert.equal(calls[0].options.cwd, dir);

  const callsBefore = calls.length;
  await assert.rejects(() => writer.compileStory(storyPath, outputPath), /Output file already exists/);
  assert.equal(calls.length, callsBefore);
  const overwritten = await writer.compileStory(storyPath, outputPath, true);
  assert.match(overwritten, /^Compiled: /m);
  assert.equal(calls.length, callsBefore + 1);

  const defaultOut = join(dir, "story.json");
  const defaultWriter = new InkleClient({
    runner: async (_command, args) => {
      writeFileSync(args[1], "{}");
      return { stdout: "", stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const defaultResult = await defaultWriter.compileStory(storyPath);
  assert.match(defaultResult, new RegExp(`^Output: ${defaultOut.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.ok(existsSync(defaultOut));
  await assert.rejects(() => defaultWriter.compileStory(storyPath), /Output file already exists/);
});

test("reports compile errors, timeouts, missing files, and missing output", async (t) => {
  const { storyPath } = makeDir(t);
  const failing = new InkleClient({
    runner: async () => ({ stdout: "", stderr: "ERROR: story.ink: 2: unexpected token", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.compileStory(storyPath), /inklecate exited with code 1: ERROR: story\.ink: 2: unexpected token/);

  const slow = new InkleClient({ runner: async () => ({ stdout: "partial", stderr: "", exitCode: null, timedOut: true }) });
  await assert.rejects(() => slow.compileStory(storyPath), /inklecate timed out/);

  const lazy = new InkleClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: 0, timedOut: false }) });
  await assert.rejects(() => lazy.compileStory(storyPath), /did not write/);

  const enoent = new InkleClient({
    runner: async () => {
      throw new Error("spawn inklecate ENOENT");
    },
  });
  await assert.rejects(() => enoent.validateStory(storyPath), /Could not run "inklecate": spawn inklecate ENOENT/);
  await assert.rejects(() => lazy.compileStory(join(storyPath, "..", "nope.ink")), /storyPath not found/);
  await assert.rejects(() => lazy.compileStory(" "), /storyPath must be 1 to 4096 characters/);
});

test("validates a story through a temporary output that is removed", async (t) => {
  const { storyPath, dir } = makeDir(t);
  let seenArgs;
  let tempExistedDuringRun = false;
  const client = new InkleClient({
    runner: async (_command, args) => {
      seenArgs = args;
      tempExistedDuringRun = existsSync(args[1]);
      return { stdout: "", stderr: "WARNING: unused variable", exitCode: 0, timedOut: false };
    },
  });
  const output = await client.validateStory(storyPath);
  assert.match(output, /^Valid: .*story\.ink$/m);
  assert.match(output, /^Exit code: 0$/m);
  assert.match(output, /^Messages:\nWARNING: unused variable$/m);
  assert.equal(seenArgs[0], "-o");
  assert.equal(seenArgs[2], storyPath);
  assert.equal(tempExistedDuringRun, false);
  assert.equal(existsSync(seenArgs[1]), false);
  assert.notEqual(seenArgs[1].includes(dir), true);

  const noIssues = new InkleClient({
    runner: async () => ({ stdout: "", stderr: "OK", exitCode: 0, timedOut: false }),
  });
  assert.match(await noIssues.validateStory(storyPath), /^Messages:\nOK$/m);

  const failing = new InkleClient({
    runner: async () => ({ stdout: "", stderr: "ERROR: bad ink", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(() => failing.validateStory(storyPath), /Story validation failed: ERROR: bad ink/);

  const slow = new InkleClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: null, timedOut: true }) });
  await assert.rejects(() => slow.validateStory(storyPath), /inklecate timed out/);
});

test("runs a story in play mode with stdin inputs and checks limits", async (t) => {
  const { storyPath } = makeDir(t);
  const transcript = "Hello there\n\n1: Go left\n2: Go right\n?> 1\nYou went left.\n?> <User input stream closed.>\n";
  const { client, calls } = makeClient([{ stdout: transcript, exitCode: 0 }]);
  const output = await client.runStory(storyPath, ["1"], 5000);
  assert.match(output, /^Ran: .*story\.ink$/m);
  assert.match(output, /^Exit code: 0$/m);
  assert.match(output, /^Output:\nHello there/m);
  assert.match(output, /You went left\./);
  assert.deepEqual(calls[0].args, ["-p", storyPath]);
  assert.equal(calls[0].options.input, "1\n");
  assert.equal(calls[0].options.timeoutMs, 5000);

  const noInput = makeClient([{ stdout: "Hello\n", exitCode: 0 }]);
  await noInput.client.runStory(storyPath);
  assert.equal(noInput.calls[0].options.input, "");
  assert.equal(noInput.calls[0].options.timeoutMs, 30000);

  const withStderr = makeClient([{ stdout: "Hi\n", stderr: "warning line", exitCode: 0 }]);
  assert.match(await withStderr.client.runStory(storyPath), /^Messages:\nwarning line$/m);

  const failing = makeClient([{ stdout: "boom", stderr: "ERROR: bad divert", exitCode: 1 }]);
  await assert.rejects(() => failing.client.runStory(storyPath, ["1"]), /inklecate exited with code 1: boom\nERROR: bad divert/);

  await assert.rejects(() => client.runStory(storyPath, Array.from({ length: 51 }, () => "1")), /inputs must contain 50 items or fewer/);
  await assert.rejects(() => client.runStory(storyPath, ["a\nb"]), /Inputs must not contain control characters/);
  await assert.rejects(() => client.runStory(storyPath, ["x".repeat(201)]), /Each input must be 200 characters or fewer/);
  await assert.rejects(() => client.runStory(storyPath, [], 50), /timeoutMs must be an integer from 100 to 600000/);
  await assert.rejects(() => new InkleClient({ runner: async () => ({ stdout: "", stderr: "", exitCode: 0, timedOut: false }) }).runStory(join(storyPath, "..", "nope.ink")), /storyPath not found/);
  assert.ok(new InkleError("x") instanceof Error);
});
