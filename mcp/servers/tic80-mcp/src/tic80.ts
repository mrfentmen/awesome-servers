import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, extname, resolve } from "node:path";

export class TicError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TicError";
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

export interface TicClientOptions {
  binary?: string;
  timeoutMs?: number;
  runner?: CliRunner;
}

export const LANGUAGES = [
  "lua",
  "moon",
  "yue",
  "fennel",
  "js",
  "scheme",
  "squirrel",
  "python",
  "wren",
  "ruby",
  "janet",
  "miniscript",
  "gravity",
  "forth",
  "wasm",
] as const;

export const NATIVE_TARGETS = ["win", "linux", "linuxarm", "mac", "macintel", "binary"] as const;

const CONTROL_RE = /[\u0000-\u001f]/;
const MAX_OUTPUT_CHARS = 200_000;
const SAVE_EXTENSIONS = [".tic", ".png"];
const TEXT_LANGUAGES: Record<string, string> = {
  ".lua": "lua",
  ".py": "python",
  ".rb": "ruby",
  ".js": "javascript",
  ".moon": "moonscript",
  ".yue": "yuescript",
  ".fnl": "fennel",
  ".nut": "squirrel",
  ".wren": "wren",
  ".janet": "janet",
  ".scm": "scheme",
  ".ms": "miniscript",
  ".fth": "forth",
  ".gravity": "gravity",
  ".wasm": "wasm",
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new TicError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new TicError(`${label} must not contain control characters.`);
  return resolve(cleaned);
}

function commandPath(value: string, label: string): string {
  const path = cleanPath(value, label);
  if (path.includes("&")) throw new TicError(`${label} must not contain "&".`);
  return path;
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new TicError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new TicError(`${label} is not a file: ${path}`);
  return path;
}

async function fileExists(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isFile();
  } catch {
    return false;
  }
}

function cleanTimeout(value: unknown, fallback: number, max = 60_000): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 100 || value > max) {
    throw new TicError(`timeoutMs must be an integer from 100 to ${max}.`);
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
    const timeoutMs = options.timeoutMs ?? 30_000;
    const child = spawn(command, args, {
      cwd: options.cwd,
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
          new TicError(
            `Could not run "${command}": binary not found. Install TIC-80 from https://tic80.com/ or set TIC80_BIN.`,
          ),
        );
        return;
      }
      fail(new TicError(`Could not run "${command}": ${error.message}`));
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

function describeFailure(result: RunResult): string {
  if (result.timedOut) return "tic80 timed out.";
  const output = combineOutput(result);
  return `tic80 exited with code ${result.exitCode ?? "unknown"}${output.length > 0 ? `: ${output}` : "."}`;
}

export class TicClient {
  private readonly binary: string;
  private readonly timeoutMs: number;
  private readonly runner: CliRunner;

  constructor(options: TicClientOptions = {}) {
    const fromEnv = process.env.TIC80_BIN?.trim();
    this.binary = options.binary?.trim() || fromEnv || "tic80";
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.runner = options.runner ?? defaultRunner;
  }

  private async run(args: string[], options: RunOptions): Promise<RunResult> {
    try {
      return await this.runner(this.binary, args, options);
    } catch (error) {
      if (error instanceof TicError) throw error;
      throw new TicError(`Could not run "${this.binary}": ${messageOf(error)}`);
    }
  }

  private async runConsole(script: string, cwd: string): Promise<RunResult> {
    return this.run(["--cli", "--skip", "--fs", cwd, "--cmd", script], { cwd, timeoutMs: this.timeoutMs });
  }

  private formatExport(cart: string, out: string, format: string, result: RunResult, size: number): string {
    const messages = combineOutput(result);
    return [
      `Exported: ${cart}`,
      `Format: ${format}`,
      `Output: ${out}`,
      `Size: ${size} bytes`,
      "Messages:",
      messages.length > 0 ? messages : "(none)",
    ].join("\n");
  }

  async newCart(outputPath: string, language?: string, overwrite = false): Promise<string> {
    const out = commandPath(outputPath, "outputPath");
    const ext = extname(out).toLowerCase();
    if (!SAVE_EXTENSIONS.includes(ext)) throw new TicError("outputPath must end with .tic or .png.");
    let chosen: string | undefined;
    if (language !== undefined) {
      if (!(LANGUAGES as readonly string[]).includes(language)) {
        throw new TicError(`language must be one of: ${LANGUAGES.join(", ")}.`);
      }
      chosen = language;
    }
    if (overwrite !== true && (await fileExists(out))) {
      throw new TicError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
    }
    try {
      await mkdir(dirname(out), { recursive: true });
    } catch (error) {
      throw new TicError(`Could not create output directory "${dirname(out)}": ${messageOf(error)}`);
    }
    const script = `new${chosen !== undefined ? ` ${chosen}` : ""} & save ${out} & exit`;
    const result = await this.runConsole(script, dirname(out));
    if (result.exitCode !== 0) throw new TicError(describeFailure(result));
    let size: number;
    try {
      const info = await stat(out);
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
    } catch {
      const output = combineOutput(result);
      throw new TicError(`tic80 reported success but did not write ${out}.${output.length > 0 ? ` Output: ${output}` : ""}`);
    }
    const messages = combineOutput(result);
    return [
      `Created: ${out}`,
      `Language: ${chosen ?? "default"}`,
      `Size: ${size} bytes`,
      "Messages:",
      messages.length > 0 ? messages : "(none)",
    ].join("\n");
  }

  async runCart(cartPath: string, timeoutMs?: number): Promise<string> {
    const cart = await requireFile(cartPath, "cartPath");
    const timeout = cleanTimeout(timeoutMs, 5000, 60_000);
    const cwd = dirname(cart);
    const result = await this.run([cart, "--cli", "--skip", "--fs", cwd], { cwd, timeoutMs: timeout });
    const output = clip(combineOutput(result));
    if (!result.timedOut && result.exitCode !== 0) throw new TicError(describeFailure(result));
    const status = result.timedOut ? `stopped after ${timeout} ms timeout` : "exited";
    return [
      `Ran: ${cart}`,
      `Exit code: ${result.exitCode === null ? "none" : String(result.exitCode)}`,
      `Status: ${status}`,
      "Output:",
      output.length > 0 ? output : "(no output)",
    ].join("\n");
  }

  async exportHtml(cartPath: string, outputPath: string, overwrite = false): Promise<string> {
    const cart = await requireFile(cartPath, "cartPath");
    const out = commandPath(outputPath, "outputPath");
    if (overwrite !== true && (await fileExists(out))) {
      throw new TicError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
    }
    await mkdir(dirname(out), { recursive: true });
    const result = await this.runConsole(`load ${cart} & export html ${out} & exit`, dirname(cart));
    if (result.exitCode !== 0) throw new TicError(describeFailure(result));
    let size: number;
    try {
      const info = await stat(out);
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
    } catch {
      const output = combineOutput(result);
      throw new TicError(`tic80 reported success but did not write ${out}.${output.length > 0 ? ` Output: ${output}` : ""}`);
    }
    return this.formatExport(cart, out, "html", result, size);
  }

  async exportNative(cartPath: string, outputPath: string, target?: string, overwrite = false): Promise<string> {
    const cart = await requireFile(cartPath, "cartPath");
    const out = commandPath(outputPath, "outputPath");
    let chosen = "binary";
    if (target !== undefined) {
      if (!(NATIVE_TARGETS as readonly string[]).includes(target)) {
        throw new TicError(`target must be one of: ${NATIVE_TARGETS.join(", ")}.`);
      }
      chosen = target;
    }
    if (overwrite !== true && (await fileExists(out))) {
      throw new TicError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
    }
    await mkdir(dirname(out), { recursive: true });
    const result = await this.runConsole(`load ${cart} & export ${chosen} ${out} & exit`, dirname(cart));
    if (result.exitCode !== 0) throw new TicError(describeFailure(result));
    let size: number;
    try {
      const info = await stat(out);
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
    } catch {
      const output = combineOutput(result);
      throw new TicError(`tic80 reported success but did not write ${out}.${output.length > 0 ? ` Output: ${output}` : ""}`);
    }
    return this.formatExport(cart, out, `native ${chosen}`, result, size);
  }

  async exportSprites(
    cartPath: string,
    outputPath: string,
    options: { bank?: number; vbank?: number; overwrite?: boolean } = {},
  ): Promise<string> {
    const cart = await requireFile(cartPath, "cartPath");
    const out = commandPath(outputPath, "outputPath");
    let extra = "";
    if (options.bank !== undefined) {
      if (typeof options.bank !== "number" || !Number.isInteger(options.bank) || options.bank < 0 || options.bank > 7) {
        throw new TicError("bank must be an integer from 0 to 7.");
      }
      extra += ` bank=${options.bank}`;
    }
    if (options.vbank !== undefined) {
      if (typeof options.vbank !== "number" || !Number.isInteger(options.vbank) || options.vbank < 0 || options.vbank > 1) {
        throw new TicError("vbank must be an integer from 0 to 1.");
      }
      extra += ` vbank=${options.vbank}`;
    }
    if (options.overwrite !== true && (await fileExists(out))) {
      throw new TicError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
    }
    await mkdir(dirname(out), { recursive: true });
    const result = await this.runConsole(`load ${cart} & export sprites ${out}${extra} & exit`, dirname(cart));
    if (result.exitCode !== 0) throw new TicError(describeFailure(result));
    let size: number;
    try {
      const info = await stat(out);
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
    } catch {
      const output = combineOutput(result);
      throw new TicError(`tic80 reported success but did not write ${out}.${output.length > 0 ? ` Output: ${output}` : ""}`);
    }
    return this.formatExport(cart, out, "sprites", result, size);
  }

  async exportSound(
    cartPath: string,
    outputPath: string,
    options: { kind?: string; id?: number; overwrite?: boolean } = {},
  ): Promise<string> {
    const cart = await requireFile(cartPath, "cartPath");
    const out = commandPath(outputPath, "outputPath");
    const kind = options.kind ?? "sfx";
    if (kind !== "sfx" && kind !== "music") throw new TicError('kind must be "sfx" or "music".');
    const id = options.id ?? 0;
    const maxId = kind === "music" ? 7 : 63;
    if (typeof id !== "number" || !Number.isInteger(id) || id < 0 || id > maxId) {
      throw new TicError(`id must be an integer from 0 to ${maxId} for ${kind}.`);
    }
    if (options.overwrite !== true && (await fileExists(out))) {
      throw new TicError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
    }
    await mkdir(dirname(out), { recursive: true });
    const result = await this.runConsole(`load ${cart} & export ${kind} ${out} id=${id} & exit`, dirname(cart));
    if (result.exitCode !== 0) throw new TicError(describeFailure(result));
    let size: number;
    try {
      const info = await stat(out);
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
    } catch {
      const output = combineOutput(result);
      throw new TicError(`tic80 reported success but did not write ${out}.${output.length > 0 ? ` Output: ${output}` : ""}`);
    }
    return this.formatExport(cart, out, `sound ${kind}`, result, size);
  }

  async inspectCart(cartPath: string): Promise<string> {
    return inspectCartFile(cartPath);
  }
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export async function inspectCartFile(cartPath: string): Promise<string> {
  const cart = await requireFile(cartPath, "cartPath");
  const info = await stat(cart);
  if (info.size === 0) throw new TicError(`Cart file is empty: ${cart}`);
  if (info.size > 5_000_000) throw new TicError("cartPath must be 5 MB or smaller.");
  let buffer: Buffer;
  try {
    buffer = await readFile(cart);
  } catch (error) {
    throw new TicError(`Could not read cart "${cart}": ${messageOf(error)}`);
  }
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const ext = extname(cart).toLowerCase();
  const header = [`Cart: ${cart}`];
  const stats = [`Size: ${info.size} bytes`, `SHA-256: ${sha256}`];
  if (ext === ".png") {
    const valid = buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_SIGNATURE);
    return [
      ...header,
      "Kind: PNG cartridge",
      valid ? "PNG signature: valid" : "PNG signature: invalid",
      ...stats,
    ].join("\n");
  }
  const language = TEXT_LANGUAGES[ext];
  if (language !== undefined) {
    const text = buffer.toString("utf8");
    if (buffer.includes(0)) {
      return [...header, "Kind: Binary file with a text-cartridge extension", ...stats].join("\n");
    }
    const trimmed = text.endsWith("\n") ? text.slice(0, text.endsWith("\r\n") ? -2 : -1) : text;
    const sourceLines = trimmed.length === 0 ? [] : trimmed.split(/\r?\n/);
    const words = trimmed.split(/\s+/).filter((word) => word.length > 0).length;
    const hasTic = /\b(?:function\s+TIC\s*\(|TIC\s*=\s*function\b)/.test(text);
    return [
      ...header,
      `Kind: Text cartridge (${basename(cart)})`,
      ...stats,
      `Language: ${language}`,
      `Lines: ${sourceLines.length}`,
      `Words: ${words}`,
      `TIC function: ${hasTic ? "yes" : "no"}`,
    ].join("\n");
  }
  if (ext === ".tic") {
    return [...header, "Kind: Binary TIC cartridge", ...stats, `First byte: ${buffer[0]}`].join("\n");
  }
  const looksBinary = buffer.subarray(0, Math.min(buffer.length, 64)).includes(0);
  return [...header, looksBinary ? "Kind: Binary file" : "Kind: Text file", ...stats].join("\n");
}
