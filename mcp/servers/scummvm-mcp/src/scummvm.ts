import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export class ScummvmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScummvmError";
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
  signal?: AbortSignal;
}

export type CliRunner = (command: string, args: string[], options: RunOptions) => Promise<RunResult>;
export type DetachedSpawner = (command: string, args: string[], cwd?: string) => Promise<{ pid: number }>;

export interface ScummvmClientOptions {
  binary?: string;
  timeoutMs?: number;
  runner?: CliRunner;
  spawner?: DetachedSpawner;
}

const CONTROL_RE = /[\u0000-\u001f]/;
const MAX_OUTPUT_CHARS = 200_000;
const GAME_ID_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const SETTING_KEY_RE = /^[A-Za-z0-9_.-]{1,80}$/;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new ScummvmError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new ScummvmError(`${label} must not contain control characters.`);
  return resolve(cleaned);
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new ScummvmError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new ScummvmError(`${label} is not a file: ${path}`);
  return path;
}

async function requireDir(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new ScummvmError(`${label} not found: ${path}`);
  }
  if (!info.isDirectory()) throw new ScummvmError(`${label} is not a directory: ${path}`);
  return path;
}

function cleanGameId(value: unknown): string {
  if (typeof value !== "string") throw new ScummvmError("gameId must be a string.");
  const cleaned = value.trim();
  if (!GAME_ID_RE.test(cleaned)) {
    throw new ScummvmError("gameId must be 1 to 64 letters, numbers, dots, dashes, or underscores.");
  }
  return cleaned;
}

function clip(text: string): string {
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return `${text.slice(0, MAX_OUTPUT_CHARS)}\n... (output truncated)`;
}

export const defaultRunner: CliRunner = (command, args, options) =>
  new Promise((resolvePromise, rejectPromise) => {
    let settled = false;
    let timedOut = false;
    const timeoutMs = options.timeoutMs ?? 30_000;
    const child = spawn(command, args, {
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
        fail(
          new ScummvmError(
            `Could not run "${command}": binary not found. Install ScummVM from https://www.scummvm.org/downloads/ or set SCUMMVM_BIN.`,
          ),
        );
        return;
      }
      fail(new ScummvmError(`Could not run "${command}": ${error.message}`));
    });
    child.on("close", (code) => {
      finish({ stdout, stderr, exitCode: code, timedOut });
    });
  });

export const defaultSpawner: DetachedSpawner = (command, args, cwd) =>
  new Promise((resolvePromise, rejectPromise) => {
    let child;
    try {
      child = spawn(command, args, {
        ...(cwd !== undefined ? { cwd } : {}),
        detached: true,
        stdio: "ignore",
        shell: false,
      });
    } catch (error) {
      rejectPromise(new ScummvmError(`Could not launch "${command}": ${messageOf(error)}`));
      return;
    }
    const onError = (error: NodeJS.ErrnoException) => {
      child.removeListener("spawn", onSpawn);
      if (error.code === "ENOENT") {
        rejectPromise(
          new ScummvmError(
            `Could not launch "${command}": binary not found. Install ScummVM from https://www.scummvm.org/downloads/ or set SCUMMVM_BIN.`,
          ),
        );
        return;
      }
      rejectPromise(new ScummvmError(`Could not launch "${command}": ${error.message}`));
    };
    const onSpawn = () => {
      child.removeListener("error", onError);
      child.unref();
      resolvePromise({ pid: child.pid ?? 0 });
    };
    child.once("error", onError);
    child.once("spawn", onSpawn);
  });

function combineOutput(result: RunResult): string {
  const parts: string[] = [];
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  if (stdout.length > 0) parts.push(stdout);
  if (stderr.length > 0) parts.push(stderr);
  return clip(parts.join("\n"));
}

function describeFailure(result: RunResult): string {
  if (result.timedOut) return "scummvm timed out.";
  const output = combineOutput(result);
  return `scummvm exited with code ${result.exitCode ?? "unknown"}${output.length > 0 ? `: ${output}` : "."}`;
}

export class ScummvmClient {
  private readonly binary: string;
  private readonly timeoutMs: number;
  private readonly runner: CliRunner;
  private readonly spawner: DetachedSpawner;

  constructor(options: ScummvmClientOptions = {}) {
    const fromEnv = process.env.SCUMMVM_BIN?.trim();
    this.binary = options.binary?.trim() || fromEnv || "scummvm";
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.runner = options.runner ?? defaultRunner;
    this.spawner = options.spawner ?? defaultSpawner;
  }

  private async run(args: string[]): Promise<RunResult> {
    try {
      return await this.runner(this.binary, args, { timeoutMs: this.timeoutMs });
    } catch (error) {
      if (error instanceof ScummvmError) throw error;
      throw new ScummvmError(`Could not run "${this.binary}": ${messageOf(error)}`);
    }
  }

  async getVersion(): Promise<string> {
    const result = await this.run(["--version"]);
    if (result.exitCode !== 0) throw new ScummvmError(describeFailure(result));
    const output = clip(result.stdout.trim() || result.stderr.trim());
    return ["Version:", output.length > 0 ? output : "(no output)"].join("\n");
  }

  async listAudioDevices(): Promise<string> {
    const result = await this.run(["--list-audio-devices"]);
    if (result.exitCode !== 0) throw new ScummvmError(describeFailure(result));
    const output = clip(result.stdout.trim() || result.stderr.trim());
    return ["Audio devices:", output.length > 0 ? output : "(no output)"].join("\n");
  }

  async detectGames(path: string, gameId?: string): Promise<string> {
    const dir = await requireDir(path, "path");
    const args = [`--path=${dir}`, "--detect"];
    let target: string | undefined;
    if (gameId !== undefined) {
      target = cleanGameId(gameId);
      args.push(`--game=${target}`);
    }
    const result = await this.run(args);
    if (result.exitCode !== 0) throw new ScummvmError(describeFailure(result));
    const output = clip(result.stdout.trim() || result.stderr.trim());
    const lines = [`Detected in: ${dir}`];
    if (target !== undefined) lines.push(`Target game: ${target}`);
    lines.push(output.length > 0 ? output : "No games detected.");
    return lines.join("\n");
  }

  async launchGame(options: {
    path?: string;
    gameId?: string;
    autoDetect?: boolean;
    configPath?: string;
  }): Promise<string> {
    const args: string[] = [];
    let config: string | undefined;
    if (options.configPath !== undefined) {
      config = await requireFile(options.configPath, "configPath");
      args.push(`--config=${config}`);
    }
    let dir: string | undefined;
    if (options.path !== undefined) {
      dir = await requireDir(options.path, "path");
      args.push(`--path=${dir}`);
    }
    const autoDetect = options.autoDetect === true;
    let gameId: string | undefined;
    if (options.gameId !== undefined) gameId = cleanGameId(options.gameId);
    if (autoDetect && gameId !== undefined) {
      throw new ScummvmError("Provide either gameId or autoDetect true, not both.");
    }
    if (!autoDetect && gameId === undefined) {
      throw new ScummvmError("Provide gameId or set autoDetect true.");
    }
    if (autoDetect) args.push("--auto-detect");
    else if (gameId !== undefined) args.push(gameId);
    let pid: number;
    try {
      const launched = await this.spawner(this.binary, args, dir);
      pid = launched.pid;
    } catch (error) {
      if (error instanceof ScummvmError) throw error;
      throw new ScummvmError(`Could not launch "${this.binary}": ${messageOf(error)}`);
    }
    return [
      `Launched: ${autoDetect ? "auto-detect" : (gameId ?? "")}`,
      `Path: ${dir ?? "(default)"}`,
      `Config: ${config ?? "(default)"}`,
      `PID: ${pid}`,
    ].join("\n");
  }

  async readConfig(configPath: string): Promise<string> {
    const path = await requireFile(configPath, "configPath");
    let content: string;
    try {
      content = await readFile(path, "utf8");
    } catch (error) {
      throw new ScummvmError(`Could not read config "${path}": ${messageOf(error)}`);
    }
    const sections = parseConfigText(content);
    const lines = [`Config: ${path}`];
    if (sections.length === 0) {
      lines.push("Sections (0): (none)");
      return lines.join("\n");
    }
    lines.push(`Sections (${sections.length}):`);
    for (const section of sections) {
      lines.push(`[${section.name}]`);
      for (const [key, value] of section.entries) lines.push(`  ${key} = ${value}`);
    }
    return lines.join("\n");
  }

  async setConfig(
    configPath: string,
    section: string,
    settings: Record<string, unknown>,
  ): Promise<string> {
    const path = cleanPath(configPath, "configPath");
    if (typeof section !== "string") throw new ScummvmError("section must be a string.");
    const sectionName = section.trim();
    if (sectionName.length === 0 || sectionName.length > 64 || /[\[\]]/.test(sectionName) || CONTROL_RE.test(sectionName)) {
      throw new ScummvmError("section must be 1 to 64 characters with no brackets or control characters.");
    }
    const entries = Object.entries(settings ?? {});
    if (entries.length === 0) throw new ScummvmError("settings must contain at least one key.");
    const cleanSettings = new Map<string, string>();
    for (const [key, value] of entries) {
      if (!SETTING_KEY_RE.test(key)) {
        throw new ScummvmError(`Setting name "${key}" must use 1 to 80 letters, numbers, dots, dashes, or underscores.`);
      }
      if (typeof value !== "string") throw new ScummvmError(`Setting "${key}" must be a string.`);
      const cleaned = value.trim();
      if (cleaned.length > 1000 || CONTROL_RE.test(cleaned)) {
        throw new ScummvmError(`Setting "${key}" must be one line of 1000 characters or fewer.`);
      }
      cleanSettings.set(key, cleaned);
    }
    let existing: string | undefined;
    try {
      existing = await readFile(path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw new ScummvmError(`Could not read config "${path}": ${messageOf(error)}`);
      }
      existing = undefined;
    }
    const lines = existing === undefined ? [] : existing.split(/\r?\n/);
    while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
    const start = lines.findIndex((line) => {
      const match = /^\s*\[(.*)\]\s*$/.exec(line);
      return match !== null && match[1].trim() === sectionName;
    });
    if (start === -1) {
      if (lines.length > 0 && lines[lines.length - 1].trim() !== "") lines.push("");
      lines.push(`[${sectionName}]`);
      for (const [key, value] of cleanSettings) lines.push(`${key}=${value}`);
    } else {
      let end = start + 1;
      while (end < lines.length && !/^\s*\[.*\]\s*$/.test(lines[end])) end++;
      for (const [key, value] of cleanSettings) {
        const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const lineRe = new RegExp(`^\\s*${escaped}\\s*=`);
        let index = -1;
        for (let i = start + 1; i < end; i++) {
          if (lineRe.test(lines[i])) {
            index = i;
            break;
          }
        }
        if (index >= 0) lines[index] = `${key}=${value}`;
        else {
          lines.splice(end, 0, `${key}=${value}`);
          end++;
        }
      }
    }
    const newContent = `${lines.join("\n")}\n`;
    const parsed = parseConfigText(newContent);
    const check = parsed.find((item) => item.name === sectionName);
    if (check === undefined || [...cleanSettings].some(([key, value]) => check.entries.get(key) !== value)) {
      throw new ScummvmError("Refusing to write an invalid ScummVM config.");
    }
    let backup: string | undefined;
    if (existing !== undefined) {
      const stamp = Date.now();
      for (let attempt = 0; attempt < 100; attempt++) {
        const candidate = `${path}.bak.${stamp}${attempt === 0 ? "" : `.${attempt}`}`;
        try {
          await stat(candidate);
          continue;
        } catch {
          backup = candidate;
          break;
        }
      }
      if (backup === undefined) throw new ScummvmError(`Could not choose a backup file name for "${path}".`);
      try {
        await copyFile(path, backup, constants.COPYFILE_EXCL);
      } catch (error) {
        throw new ScummvmError(`Could not back up "${path}": ${messageOf(error)}`);
      }
    }
    try {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, newContent, "utf8");
    } catch (error) {
      throw new ScummvmError(`Could not write config "${path}": ${messageOf(error)}`);
    }
    return [
      `Updated: ${path}`,
      `Section: ${sectionName}`,
      `Settings set: ${[...cleanSettings.keys()].join(", ")}`,
      `Backup: ${backup ?? "(no previous file)"}`,
    ].join("\n");
  }
}

interface ConfigSection {
  name: string;
  entries: Map<string, string>;
}

function parseConfigText(content: string): ConfigSection[] {
  const sections: ConfigSection[] = [];
  let current: ConfigSection | undefined;
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#") || line.startsWith(";")) continue;
    const header = /^\[(.+)\]\s*$/.exec(line);
    if (header !== null) {
      current = { name: header[1].trim(), entries: new Map() };
      sections.push(current);
      continue;
    }
    const index = line.indexOf("=");
    if (index <= 0 || current === undefined) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (key !== "") current.entries.set(key, value);
  }
  return sections;
}
