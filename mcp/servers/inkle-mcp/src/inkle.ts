import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";

export class InkleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InkleError";
  }
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
}

export interface RunOptions {
  input?: string;
  timeoutMs?: number;
  cwd?: string;
  signal?: AbortSignal;
}

export type CliRunner = (command: string, args: string[], options: RunOptions) => Promise<RunResult>;

export interface InkleClientOptions {
  binary?: string;
  timeoutMs?: number;
  runner?: CliRunner;
}

const CONTROL_RE = /[\u0000-\u001f]/;
const MAX_OUTPUT_CHARS = 200_000;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new InkleError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new InkleError(`${label} must not contain control characters.`);
  return resolve(cleaned);
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new InkleError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new InkleError(`${label} is not a file: ${path}`);
  return path;
}

function cleanTimeout(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 100 || value > 600_000) {
    throw new InkleError("timeoutMs must be an integer from 100 to 600000.");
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
      stdio: ["pipe", "pipe", "pipe"],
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
          new InkleError(
            `Could not run "${command}": binary not found. Install inklecate from https://github.com/inkle/ink/releases or set INKLECATE_BIN.`,
          ),
        );
        return;
      }
      fail(new InkleError(`Could not run "${command}": ${error.message}`));
    });
    child.on("close", (code) => {
      finish({ stdout, stderr, exitCode: code, timedOut });
    });
    if (options.input !== undefined && options.input.length > 0) child.stdin.end(options.input);
    else child.stdin.end();
  });

function combineOutput(result: RunResult): string {
  const parts: string[] = [];
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  if (stdout.length > 0) parts.push(stdout);
  if (stderr.length > 0) parts.push(stderr);
  return clip(parts.join("\n"));
}

function describeFailure(command: string, result: RunResult): string {
  if (result.timedOut) return `${command} timed out.`;
  const output = combineOutput(result);
  return `${command} exited with code ${result.exitCode ?? "unknown"}${output.length > 0 ? `: ${output}` : "."}`;
}

export class InkleClient {
  private readonly binary: string;
  private readonly timeoutMs: number;
  private readonly runner: CliRunner;

  constructor(options: InkleClientOptions = {}) {
    const fromEnv = process.env.INKLECATE_BIN?.trim();
    this.binary = options.binary?.trim() || fromEnv || "inklecate";
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.runner = options.runner ?? defaultRunner;
  }

  private async run(args: string[], options: RunOptions): Promise<RunResult> {
    try {
      return await this.runner(this.binary, args, options);
    } catch (error) {
      if (error instanceof InkleError) throw error;
      throw new InkleError(`Could not run "${this.binary}": ${messageOf(error)}`);
    }
  }

  async compileStory(storyPath: string, outputPath?: string, overwrite = false): Promise<string> {
    const source = await requireFile(storyPath, "storyPath");
    const defaultOutput = extname(source).toLowerCase() === ".ink"
      ? `${source.slice(0, -4)}.json`
      : `${source}.json`;
    const output = outputPath === undefined ? defaultOutput : cleanPath(outputPath, "outputPath");
    if (overwrite !== true) {
      try {
        await stat(output);
        throw new InkleError(`Output file already exists: ${output} (pass overwrite true to replace it).`);
      } catch (error) {
        if (error instanceof InkleError) throw error;
      }
    }
    const timeoutMs = cleanTimeout(undefined, this.timeoutMs);
    const result = await this.run(["-o", output, source], { cwd: dirname(source), timeoutMs });
    if (result.exitCode !== 0) throw new InkleError(describeFailure("inklecate", result));
    let size: number;
    try {
      const info = await stat(output);
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
    } catch {
      throw new InkleError(`inklecate reported success but did not write ${output}.`);
    }
    const messages = combineOutput(result);
    return [
      `Compiled: ${source}`,
      `Output: ${output}`,
      `Size: ${size} bytes`,
      "Messages:",
      messages.length > 0 ? messages : "(none)",
    ].join("\n");
  }

  async validateStory(storyPath: string): Promise<string> {
    const source = await requireFile(storyPath, "storyPath");
    const tempDir = await mkdtemp(join(tmpdir(), "inkle-mcp-validate-"));
    const tempOutput = join(tempDir, "story.json");
    try {
      const result = await this.run(["-o", tempOutput, source], {
        cwd: dirname(source),
        timeoutMs: this.timeoutMs,
      });
      const messages = combineOutput(result);
      if (result.timedOut) throw new InkleError("inklecate timed out.");
      if (result.exitCode !== 0) {
        throw new InkleError(
          `Story validation failed: ${messages.length > 0 ? messages : `inklecate exited with code ${result.exitCode ?? "unknown"}.`}`,
        );
      }
      return [
        `Valid: ${source}`,
        "Exit code: 0",
        "Messages:",
        messages.length > 0 ? messages : "(no issues)",
      ].join("\n");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }

  async runStory(storyPath: string, inputs: string[] = [], timeoutMs?: number): Promise<string> {
    const source = await requireFile(storyPath, "storyPath");
    if (!Array.isArray(inputs)) throw new InkleError("inputs must be an array of strings.");
    if (inputs.length > 50) throw new InkleError("inputs must contain 50 items or fewer.");
    for (const input of inputs) {
      if (typeof input !== "string") throw new InkleError("Each input must be a string.");
      if (input.length > 200) throw new InkleError("Each input must be 200 characters or fewer.");
      if (CONTROL_RE.test(input)) throw new InkleError("Inputs must not contain control characters.");
    }
    const timeout = cleanTimeout(timeoutMs, this.timeoutMs);
    const stdin = inputs.length > 0 ? `${inputs.join("\n")}\n` : "";
    const result = await this.run(["-p", source], { cwd: dirname(source), input: stdin, timeoutMs: timeout });
    if (result.exitCode !== 0) throw new InkleError(describeFailure("inklecate", result));
    const output = clip(result.stdout.trim());
    const errors = clip(result.stderr.trim());
    const lines = [`Ran: ${source}`, `Exit code: ${result.exitCode ?? 0}`, "Output:", output.length > 0 ? output : "(no output)"];
    if (errors.length > 0) lines.push("Messages:", errors);
    return lines.join("\n");
  }
}

export interface StoryInfo {
  lines: number;
  words: number;
  knots: { name: string; line: number }[];
  stitches: { name: string; line: number }[];
  includes: string[];
  variables: string[];
  lists: string[];
  constants: string[];
  todos: number[];
}

export async function inspectStory(storyPath: string): Promise<string> {
  const source = await requireFile(storyPath, "storyPath");
  const info = await stat(source);
  if (info.size > 2_000_000) throw new InkleError("storyPath must be 2 MB or smaller.");
  let content: string;
  try {
    content = await readFile(source, "utf8");
  } catch (error) {
    throw new InkleError(`Could not read story file "${source}": ${messageOf(error)}`);
  }
  if (content.trim().length === 0) throw new InkleError(`Story file is empty: ${source}`);
  const lines = (content.endsWith("\n") ? content.slice(0, content.endsWith("\r\n") ? -2 : -1) : content).split(/\r?\n/);
  const parsed: StoryInfo = {
    lines: lines.length,
    words: 0,
    knots: [],
    stitches: [],
    includes: [],
    variables: [],
    lists: [],
    constants: [],
    todos: [],
  };
  let inBlockComment = false;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const lineNumber = index + 1;
    const trimmed = line.trim();
    for (const word of trimmed.split(/\s+/)) {
      if (word.length > 0) parsed.words++;
    }
    if (inBlockComment) {
      if (trimmed.includes("*/")) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith("/*")) {
      if (!trimmed.includes("*/")) inBlockComment = true;
      continue;
    }
    if (trimmed.startsWith("//")) continue;
    const code = line.replace(/\/\/.*$/, "");
    const knot = /^\s*={2,}\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?:\([^)]*\))?\s*=*\s*$/.exec(code);
    if (knot !== null) {
      parsed.knots.push({ name: knot[1], line: lineNumber });
      continue;
    }
    const stitch = /^\s*=\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?:\([^)]*\))?\s*$/.exec(code);
    if (stitch !== null) {
      parsed.stitches.push({ name: stitch[1], line: lineNumber });
      continue;
    }
    const include = /^\s*INCLUDE\s+(\S+)/i.exec(code);
    if (include !== null) {
      parsed.includes.push(include[1]);
      continue;
    }
    const variable = /^\s*VAR\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/i.exec(code);
    if (variable !== null) {
      parsed.variables.push(variable[1]);
      continue;
    }
    const list = /^\s*LIST\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/i.exec(code);
    if (list !== null) {
      parsed.lists.push(list[1]);
      continue;
    }
    const constant = /^\s*CONST\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/i.exec(code);
    if (constant !== null) {
      parsed.constants.push(constant[1]);
      continue;
    }
    if (/\b(TODO|FIXME)\b/.test(code)) parsed.todos.push(lineNumber);
  }
  const formatNamed = (label: string, items: { name: string; line: number }[]) =>
    `${label} (${items.length}): ${items.length === 0 ? "(none)" : items.map((item) => `${item.name} (line ${item.line})`).join(", ")}`;
  const formatList = (label: string, items: string[]) =>
    `${label} (${items.length}): ${items.length === 0 ? "(none)" : items.join(", ")}`;
  return [
    `Story: ${source}`,
    `Lines: ${parsed.lines} | Words: ${parsed.words}`,
    formatNamed("Knots", parsed.knots),
    formatNamed("Stitches", parsed.stitches),
    formatList("Includes", parsed.includes),
    formatList("Variables", parsed.variables),
    formatList("Lists", parsed.lists),
    formatList("Constants", parsed.constants),
    formatList("TODOs", parsed.todos.map((line) => `line ${line}`)),
  ].join("\n");
}

