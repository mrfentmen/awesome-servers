import { spawn } from "node:child_process";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

export class LgsmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LgsmError";
  }
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
}

export interface RunOptions {
  timeoutMs?: number;
  cwd?: string;
  signal?: AbortSignal;
}

export type CliRunner = (command: string, args: string[], options: RunOptions) => Promise<RunResult>;

export interface LgsmClientOptions {
  serverDir?: string;
  bash?: string;
  timeoutMs?: number;
  runner?: CliRunner;
}

export const LOG_TYPES = ["script", "server", "console"] as const;

const CONTROL_RE = /[\u0000-\u001f]/;
const NAME_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const MAX_OUTPUT_CHARS = 200_000;
const MAX_LOG_BYTES = 10 * 1024 * 1024;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new LgsmError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new LgsmError(`${label} must not contain control characters.`);
  return resolve(cleaned);
}

function cleanName(value: unknown, label: string): string {
  if (typeof value !== "string") throw new LgsmError(`${label} must be a string.`);
  const cleaned = value.trim();
  if (!NAME_RE.test(cleaned)) {
    throw new LgsmError(`${label} must be 1 to 64 letters, numbers, dots, dashes, or underscores.`);
  }
  return cleaned;
}

function cleanAllowlist(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new LgsmError("allowlist must contain at least one server name.");
  }
  if (value.length > 100) throw new LgsmError("allowlist must contain 100 server names or fewer.");
  const cleaned: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !NAME_RE.test(entry.trim())) {
      throw new LgsmError("allowlist entries must use 1 to 64 letters, numbers, dots, dashes, or underscores.");
    }
    cleaned.push(entry.trim());
  }
  return cleaned;
}

function cleanTimeout(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 100 || value > 300_000) {
    throw new LgsmError("timeoutMs must be an integer from 100 to 300000.");
  }
  return value;
}

function clip(text: string): string {
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return `${text.slice(0, MAX_OUTPUT_CHARS)}\n... (output truncated)`;
}

export const defaultRunner: CliRunner = (command, args, options) =>
  new Promise((resolvePromise, rejectPromise) => {
    let settled = false;
    let timedOut = false;
    const timeoutMs = options.timeoutMs ?? 60_000;
    const child = spawn(command, args, {
      ...(options.cwd !== undefined ? { cwd: options.cwd } : {}),
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      signal: options.signal,
    });
    let stdout = "";
    let stderr = "";
    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolvePromise(result);
    };
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      rejectPromise(error);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      if (stdout.length < MAX_OUTPUT_CHARS) stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      if (stderr.length < MAX_OUTPUT_CHARS) stderr += chunk;
    });
    child.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") {
        fail(new LgsmError(`Could not run "${command}": binary not found. Set LGSM_BASH to a working bash binary.`));
        return;
      }
      fail(new LgsmError(`Could not run "${command}": ${error.message}`));
    });
    child.on("close", (code) => {
      finish({ stdout, stderr, exitCode: code, timedOut });
    });
  });

function combineOutput(result: RunResult): string {
  const parts: string[] = [];
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  if (stdout.length > 0) parts.push(stdout);
  if (stderr.length > 0) parts.push(stderr);
  return clip(parts.join("\n"));
}

async function fileIsFile(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isFile();
  } catch {
    return false;
  }
}

export class LgsmClient {
  private readonly defaultServerDir: string | undefined;
  private readonly bash: string;
  private readonly timeoutMs: number;
  private readonly runner: CliRunner;

  constructor(options: LgsmClientOptions = {}) {
    this.defaultServerDir = options.serverDir?.trim() || process.env.LINUXGSM_DIR?.trim() || undefined;
    this.bash = options.bash?.trim() || process.env.LGSM_BASH?.trim() || "bash";
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.runner = options.runner ?? defaultRunner;
  }

  private async resolveBase(serverDir?: string): Promise<string> {
    const candidate = serverDir !== undefined ? serverDir : this.defaultServerDir;
    if (candidate === undefined || candidate.trim().length === 0) {
      throw new LgsmError("serverDir is required. Pass serverDir or set LINUXGSM_DIR.");
    }
    const base = cleanPath(candidate, "serverDir");
    let info;
    try {
      info = await stat(base);
    } catch {
      throw new LgsmError(`serverDir not found: ${base}`);
    }
    if (!info.isDirectory()) throw new LgsmError(`serverDir is not a directory: ${base}`);
    return base;
  }

  private async resolveServer(
    server: unknown,
    allowlist: unknown,
    serverDir?: string,
  ): Promise<{ name: string; serverPath: string; script: string }> {
    const name = cleanName(server, "server");
    const allowed = cleanAllowlist(allowlist);
    const base = await this.resolveBase(serverDir);
    if (!allowed.includes(name)) throw new LgsmError(`Server "${name}" is not in the allowlist.`);
    const serverPath = join(base, name);
    const script = join(serverPath, name);
    if (!(await fileIsFile(script))) {
      throw new LgsmError(`LinuxGSM server script not found for "${name}": ${script}`);
    }
    return { name, serverPath, script };
  }

  private async runCommand(
    command: string,
    server: unknown,
    allowlist: unknown,
    serverDir?: string,
    timeoutMs?: number,
  ): Promise<string> {
    const resolved = await this.resolveServer(server, allowlist, serverDir);
    const timeout = cleanTimeout(timeoutMs, this.timeoutMs);
    let result: RunResult;
    try {
      result = await this.runner(this.bash, [resolved.script, command], {
        cwd: resolved.serverPath,
        timeoutMs: timeout,
      });
    } catch (error) {
      if (error instanceof LgsmError) throw error;
      throw new LgsmError(`Could not run "${this.bash}": ${messageOf(error)}`);
    }
    if (result.timedOut) throw new LgsmError(`LinuxGSM ${command} timed out after ${timeout} ms.`);
    const output = combineOutput(result);
    if (result.exitCode !== 0) {
      throw new LgsmError(
        `LinuxGSM ${command} failed (exit ${result.exitCode ?? "unknown"}): ${output.length > 0 ? output : "(no output)"}`,
      );
    }
    return [
      `Server: ${resolved.name}`,
      `Command: ${command}`,
      `Exit code: ${result.exitCode ?? 0}`,
      "Output:",
      output.length > 0 ? output : "(no output)",
    ].join("\n");
  }

  async listServers(serverDir?: string, allowlist?: string[]): Promise<string> {
    const base = await this.resolveBase(serverDir);
    const allowed = allowlist === undefined ? undefined : cleanAllowlist(allowlist);
    let entries;
    try {
      entries = await readdir(base, { withFileTypes: true });
    } catch (error) {
      throw new LgsmError(`Could not read serverDir "${base}": ${messageOf(error)}`);
    }
    const names = entries
      .filter((entry) => entry.isDirectory() && NAME_RE.test(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
    const servers: { name: string; script: string }[] = [];
    for (const name of names) {
      const script = join(base, name, name);
      if (await fileIsFile(script)) servers.push({ name, script });
    }
    const lines: string[] = [`Server directory: ${base}`];
    if (servers.length === 0) {
      lines.push(`Servers (0): none found (expected <serverDir>/<name>/<name>).`);
      return lines.join("\n");
    }
    lines.push(`Servers (${servers.length}):`);
    servers.forEach((server, index) => {
      const marker = allowed === undefined ? "" : ` (${allowed.includes(server.name) ? "allowed" : "not allowed"})`;
      lines.push(`${index + 1}. ${server.name}${marker} | script: ${server.script}`);
    });
    return lines.join("\n");
  }

  async getStatus(server: string, allowlist: string[], serverDir?: string, timeoutMs?: number): Promise<string> {
    return this.runCommand("status", server, allowlist, serverDir, timeoutMs);
  }

  async getDetails(server: string, allowlist: string[], serverDir?: string, timeoutMs?: number): Promise<string> {
    return this.runCommand("details", server, allowlist, serverDir, timeoutMs);
  }

  async startServer(server: string, allowlist: string[], serverDir?: string, timeoutMs?: number): Promise<string> {
    return this.runCommand("start", server, allowlist, serverDir, timeoutMs);
  }

  async stopServer(server: string, allowlist: string[], serverDir?: string, timeoutMs?: number): Promise<string> {
    return this.runCommand("stop", server, allowlist, serverDir, timeoutMs);
  }

  async restartServer(server: string, allowlist: string[], serverDir?: string, timeoutMs?: number): Promise<string> {
    return this.runCommand("restart", server, allowlist, serverDir, timeoutMs);
  }

  async updateServer(server: string, allowlist: string[], serverDir?: string, timeoutMs?: number): Promise<string> {
    return this.runCommand("update", server, allowlist, serverDir, timeoutMs);
  }

  async getLogs(
    server: string,
    allowlist: string[],
    options: { serverDir?: string; logType?: string; lines?: number } = {},
  ): Promise<string> {
    const resolved = await this.resolveServer(server, allowlist, options.serverDir);
    const logType = options.logType ?? "script";
    if (!(LOG_TYPES as readonly string[]).includes(logType)) {
      throw new LgsmError('logType must be "script", "server", or "console".');
    }
    const lines = options.lines ?? 50;
    if (!Number.isInteger(lines) || lines < 1 || lines > 1000) {
      throw new LgsmError("lines must be an integer from 1 to 1000.");
    }
    const logDir = join(resolved.serverPath, "log", logType);
    let entries;
    try {
      entries = await readdir(logDir, { withFileTypes: true });
    } catch {
      throw new LgsmError(`No ${logType} log files found in: ${logDir}`);
    }
    let newest: { path: string; mtimeMs: number } | undefined;
    for (const entry of entries) {
      const path = join(logDir, entry.name);
      let info;
      try {
        info = await lstat(path);
      } catch {
        continue;
      }
      if (!info.isFile()) continue;
      if (newest === undefined || info.mtimeMs > newest.mtimeMs) newest = { path, mtimeMs: info.mtimeMs };
    }
    if (newest === undefined) throw new LgsmError(`No ${logType} log files found in: ${logDir}`);
    const info = await stat(newest.path);
    if (info.size > MAX_LOG_BYTES) throw new LgsmError(`Log file is larger than 10 MB: ${newest.path}`);
    let content: string;
    try {
      content = await readFile(newest.path, "utf8");
    } catch (error) {
      throw new LgsmError(`Could not read log file "${newest.path}": ${messageOf(error)}`);
    }
    const trimmed = content.endsWith("\n")
      ? content.slice(0, content.endsWith("\r\n") ? -2 : -1)
      : content;
    const rawLines = trimmed.length === 0 ? [] : trimmed.split(/\r?\n/);
    const tail = rawLines.slice(-lines);
    const outputLines = [
      `Server: ${resolved.name}`,
      `Log: ${newest.path}`,
      `Showing: last ${tail.length} of ${rawLines.length} lines`,
    ];
    if (tail.length === 0) outputLines.push("(empty log file)");
    else outputLines.push(...tail);
    return outputLines.join("\n");
  }
}
