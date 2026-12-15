import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LgsmClient, LgsmError } from "../dist/linuxgsm.js";

function makeDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "linuxgsm-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function makeServers(t) {
  const base = makeDir(t);
  mkdirSync(join(base, "csgoserver"));
  writeFileSync(join(base, "csgoserver", "csgoserver"), "#!/bin/sh\nexit 0\n");
  mkdirSync(join(base, "rustserver"));
  writeFileSync(join(base, "rustserver", "rustserver"), "#!/bin/sh\nexit 0\n");
  mkdirSync(join(base, "noscript"));
  mkdirSync(join(base, "bad name"));
  writeFileSync(join(base, "loosefile"), "x");
  return base;
}

test("list_servers finds server folders and marks allowlist members", async (t) => {
  const base = makeServers(t);
  const client = new LgsmClient({ serverDir: base });
  const output = await client.listServers();
  assert.match(output, new RegExp(`^Server directory: ${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Servers \(2\):$/m);
  assert.match(output, /^1\. csgoserver \| script: .*csgoserver\/csgoserver$/m);
  assert.match(output, /^2\. rustserver \| script: .*rustserver\/rustserver$/m);
  assert.doesNotMatch(output, /noscript|bad name|loosefile/);

  const marked = await client.listServers(undefined, ["csgoserver"]);
  assert.match(marked, /^1\. csgoserver \(allowed\) \| script:/m);
  assert.match(marked, /^2\. rustserver \(not allowed\) \| script:/m);

  const emptyBase = makeDir(t);
  const empty = await client.listServers(emptyBase);
  assert.match(empty, /^Servers \(0\): none found/m);
  await assert.rejects(() => client.listServers(join(base, "missing")), /serverDir not found/);
  const filePath = join(base, "loosefile");
  await assert.rejects(() => client.listServers(filePath), /serverDir is not a directory/);
  await assert.rejects(() => client.listServers(undefined, []), /allowlist must contain at least one server name/);
  await assert.rejects(() => client.listServers(undefined, ["a/b"]), /allowlist entries must use 1 to 64/);
  await assert.rejects(
    () => client.listServers(undefined, Array.from({ length: 101 }, () => "csgoserver")),
    /allowlist must contain 100 server names or fewer/,
  );
});

test("list_servers uses LINUXGSM_DIR and requires a serverDir when unset", async (t) => {
  const base = makeServers(t);
  const saved = process.env.LINUXGSM_DIR;
  try {
    delete process.env.LINUXGSM_DIR;
    const client = new LgsmClient();
    await assert.rejects(() => client.listServers(), /serverDir is required\. Pass serverDir or set LINUXGSM_DIR\./);
    process.env.LINUXGSM_DIR = base;
    const fromEnv = new LgsmClient();
    assert.match(await fromEnv.listServers(), /^Servers \(2\):$/m);
    const explicit = new LgsmClient({ serverDir: base });
    assert.match(await explicit.listServers(), /^Server directory: /m);
  } finally {
    if (saved === undefined) delete process.env.LINUXGSM_DIR;
    else process.env.LINUXGSM_DIR = saved;
  }
});

test("runs status and details with bash, the server script, and allowlist checks", async (t) => {
  const base = makeServers(t);
  const calls = [];
  const runner = async (command, args, options) => {
    calls.push({ command, args, options });
    return { stdout: "csgoserver: running\n", stderr: "", exitCode: 0, timedOut: false };
  };
  const client = new LgsmClient({ serverDir: base, runner });
  const status = await client.getStatus("csgoserver", ["csgoserver"], undefined, 5000);
  assert.match(status, /^Server: csgoserver$/m);
  assert.match(status, /^Command: status$/m);
  assert.match(status, /^Exit code: 0$/m);
  assert.match(status, /^Output:\ncsgoserver: running$/m);
  assert.equal(calls[0].command, "bash");
  assert.deepEqual(calls[0].args, [join(base, "csgoserver", "csgoserver"), "status"]);
  assert.equal(calls[0].options.cwd, join(base, "csgoserver"));
  assert.equal(calls[0].options.timeoutMs, 5000);

  const details = await client.getDetails("csgoserver", ["csgoserver"]);
  assert.match(details, /^Command: details$/m);
  assert.equal(calls[1].args[1], "details");
  assert.equal(calls[1].options.timeoutMs, 60000);

  await assert.rejects(() => client.getStatus("rustserver", ["csgoserver"]), /Server "rustserver" is not in the allowlist\./);
  await assert.rejects(() => client.getStatus("csgoserver", []), /allowlist must contain at least one server name/);
  await assert.rejects(() => client.getStatus("bad name", ["csgoserver"]), /server must be 1 to 64/);
  await assert.rejects(() => client.getStatus("csgoserver", ["csgoserver"], undefined, 50), /timeoutMs must be an integer from 100 to 300000/);
  await assert.rejects(() => client.getStatus("otherserver", ["otherserver"]), /LinuxGSM server script not found for "otherserver"/);

  const failing = new LgsmClient({
    serverDir: base,
    runner: async () => ({ stdout: "", stderr: "Permission denied", exitCode: 1, timedOut: false }),
  });
  await assert.rejects(
    () => failing.getStatus("csgoserver", ["csgoserver"]),
    /LinuxGSM status failed \(exit 1\): Permission denied/,
  );
  const slow = new LgsmClient({
    serverDir: base,
    runner: async () => ({ stdout: "", stderr: "", exitCode: null, timedOut: true }),
  });
  await assert.rejects(() => slow.getStatus("csgoserver", ["csgoserver"], undefined, 200), /LinuxGSM status timed out after 200 ms\./);
  const enoent = new LgsmClient({
    serverDir: base,
    runner: async () => {
      throw new Error("spawn bash ENOENT");
    },
  });
  await assert.rejects(() => enoent.getStatus("csgoserver", ["csgoserver"]), /Could not run "bash": spawn bash ENOENT/);
});

test("start, stop, restart, and update run the matching LinuxGSM commands", async (t) => {
  const base = makeServers(t);
  const calls = [];
  const client = new LgsmClient({
    serverDir: base,
    runner: async (command, args, options) => {
      calls.push({ command, args, options });
      return { stdout: `${args[1]} ok\n`, stderr: "", exitCode: 0, timedOut: false };
    },
  });
  const actions = [
    ["start", (s) => client.startServer(s, ["csgoserver"])],
    ["stop", (s) => client.stopServer(s, ["csgoserver"])],
    ["restart", (s) => client.restartServer(s, ["csgoserver"])],
    ["update", (s) => client.updateServer(s, ["csgoserver"])],
  ];
  for (const [index, [name, run]] of actions.entries()) {
    const output = await run("csgoserver");
    assert.match(output, new RegExp(`^Command: ${name}$`, "m"));
    assert.match(output, new RegExp(`^Output:\\n${name} ok$`, "m"));
    assert.equal(calls[index].args[1], name);
  }
  await assert.rejects(() => client.startServer("rustserver", ["csgoserver"]), /is not in the allowlist/);
  await assert.rejects(() => client.stopServer("csgoserver", []), /allowlist must contain at least one server name/);
  await assert.rejects(() => client.restartServer("csgoserver", ["bad/name"]), /allowlist entries must use 1 to 64/);
  await assert.rejects(() => client.updateServer("csgoserver", ["csgoserver"], undefined, 10), /timeoutMs must be an integer/);
});

test("get_logs reads the newest log file of the requested type", async (t) => {
  const base = makeServers(t);
  const scriptLogDir = join(base, "csgoserver", "log", "script");
  mkdirSync(scriptLogDir, { recursive: true });
  const older = join(scriptLogDir, "csgoserver-script-older.log");
  const newer = join(scriptLogDir, "csgoserver-script-newer.log");
  writeFileSync(older, "old line\n");
  writeFileSync(newer, Array.from({ length: 10 }, (_, index) => `line ${index + 1}`).join("\n") + "\n");
  const now = Date.now() / 1000;
  utimesSync(older, now - 100, now - 100);
  utimesSync(newer, now, now);
  const client = new LgsmClient({ serverDir: base });
  const output = await client.getLogs("csgoserver", ["csgoserver"], { lines: 3 });
  assert.match(output, /^Server: csgoserver$/m);
  assert.match(output, new RegExp(`^Log: ${newer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Showing: last 3 of 10 lines$/m);
  const logLines = output.split("\n").slice(3);
  assert.deepEqual(logLines, ["line 8", "line 9", "line 10"]);

  const all = await client.getLogs("csgoserver", ["csgoserver"]);
  assert.match(all, /^Showing: last 10 of 10 lines$/m);

  const serverDir = join(base, "csgoserver", "log", "server");
  mkdirSync(serverDir, { recursive: true });
  const emptyLog = join(serverDir, "empty.log");
  writeFileSync(emptyLog, "");
  const empty = await client.getLogs("csgoserver", ["csgoserver"], { logType: "server" });
  assert.match(empty, /^Showing: last 0 of 0 lines\n\(empty log file\)$/m);

  await assert.rejects(() => client.getLogs("csgoserver", ["csgoserver"], { logType: "console" }), /No console log files found in/);
  await assert.rejects(() => client.getLogs("csgoserver", ["csgoserver"], { logType: "system" }), /logType must be "script", "server", or "console"/);
  await assert.rejects(() => client.getLogs("csgoserver", ["csgoserver"], { lines: 0 }), /lines must be an integer from 1 to 1000/);
  await assert.rejects(() => client.getLogs("csgoserver", ["csgoserver"], { lines: 1001 }), /lines must be an integer from 1 to 1000/);
  await assert.rejects(() => client.getLogs("rustserver", ["csgoserver"]), /is not in the allowlist/);
  await assert.rejects(() => client.getLogs("csgoserver", []), /allowlist must contain at least one server name/);
  assert.ok(new LgsmError("x") instanceof Error);
});
