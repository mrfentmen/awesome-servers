import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";

export class YarnError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "YarnError";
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

export interface YarnClientOptions {
  binary?: string;
  timeoutMs?: number;
  runner?: CliRunner;
}

const CONTROL_RE = /[\u0000-\u001f]/;
const MAX_OUTPUT_CHARS = 200_000;
const OUTPUT_NAME_RE = /^[A-Za-z0-9_.-]{1,80}$/;
const START_NODE_RE = /^[A-Za-z0-9_ .-]{1,100}$/;
const COLUMN_RE = /^[A-Za-z_][A-Za-z0-9_ ]{0,29}$/;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new YarnError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new YarnError(`${label} must not contain control characters.`);
  return resolve(cleaned);
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new YarnError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new YarnError(`${label} is not a file: ${path}`);
  return path;
}

function cleanTimeout(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 100 || value > 600_000) {
    throw new YarnError("timeoutMs must be an integer from 100 to 600000.");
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
          new YarnError(
            `Could not run "${command}": binary not found. Install ysc from https://github.com/YarnSpinnerTool/YarnSpinner-Console/releases or set YSC_BIN.`,
          ),
        );
        return;
      }
      fail(new YarnError(`Could not run "${command}": ${error.message}`));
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

function describeFailure(result: RunResult): string {
  if (result.timedOut) return "ysc timed out.";
  const output = combineOutput(result);
  return `ysc exited with code ${result.exitCode ?? "unknown"}${output.length > 0 ? `: ${output}` : "."}`;
}

async function resolveYarnFiles(files: unknown): Promise<string[]> {
  if (!Array.isArray(files) || files.length === 0) throw new YarnError("files must contain at least one .yarn path.");
  if (files.length > 50) throw new YarnError("files must contain 50 paths or fewer.");
  const resolved: string[] = [];
  for (const file of files) {
    if (typeof file !== "string") throw new YarnError("Each file path must be a string.");
    resolved.push(await requireFile(file, "files"));
  }
  return resolved;
}

async function fileExists(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isFile();
  } catch {
    return false;
  }
}

async function describeOutputFile(path: string): Promise<string> {
  try {
    const info = await stat(path);
    if (info.isFile()) return `${path} (${info.size} bytes)`;
    return `${path} (not created)`;
  } catch {
    return `${path} (not created)`;
  }
}

export class YarnClient {
  private readonly binary: string;
  private readonly timeoutMs: number;
  private readonly runner: CliRunner;

  constructor(options: YarnClientOptions = {}) {
    const fromEnv = process.env.YSC_BIN?.trim();
    this.binary = options.binary?.trim() || fromEnv || "ysc";
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.runner = options.runner ?? defaultRunner;
  }

  private async run(args: string[], options: RunOptions): Promise<RunResult> {
    try {
      return await this.runner(this.binary, args, options);
    } catch (error) {
      if (error instanceof YarnError) throw error;
      throw new YarnError(`Could not run "${this.binary}": ${messageOf(error)}`);
    }
  }

  async compileYarn(
    files: string[],
    outputDirectory?: string,
    outputName?: string,
    overwrite = false,
  ): Promise<string> {
    const resolved = await resolveYarnFiles(files);
    const outDir = outputDirectory === undefined ? dirname(resolved[0]) : cleanPath(outputDirectory, "outputDirectory");
    let name: string;
    if (outputName === undefined) {
      name = resolved.length === 1 ? basename(resolved[0], extname(resolved[0])) : "Output";
    } else {
      name = outputName.trim();
    }
    if (!OUTPUT_NAME_RE.test(name) || name === "." || name === "..") {
      throw new YarnError("outputName must use 1 to 80 letters, numbers, dots, dashes, or underscores.");
    }
    const program = join(outDir, `${name}.yarnc`);
    const strings = join(outDir, `${name}-Lines.csv`);
    const metadata = join(outDir, `${name}-Metadata.csv`);
    if (overwrite !== true) {
      for (const candidate of [program, strings, metadata]) {
        if (await fileExists(candidate)) {
          throw new YarnError(`Output file already exists: ${candidate} (pass overwrite true to replace them).`);
        }
      }
    }
    try {
      await mkdir(outDir, { recursive: true });
    } catch (error) {
      throw new YarnError(`Could not create output directory "${outDir}": ${messageOf(error)}`);
    }
    const result = await this.run(
      ["compile", "--output-directory", outDir, "--output-name", name, ...resolved],
      { cwd: dirname(resolved[0]), timeoutMs: this.timeoutMs },
    );
    if (result.exitCode !== 0) throw new YarnError(describeFailure(result));
    if (!(await fileExists(program))) {
      throw new YarnError(`ysc reported success but did not write ${program}.`);
    }
    const messages = combineOutput(result);
    return [
      `Compiled: ${resolved.length} file(s)`,
      `Output directory: ${outDir}`,
      `Program: ${await describeOutputFile(program)}`,
      `Strings: ${await describeOutputFile(strings)}`,
      `Metadata: ${await describeOutputFile(metadata)}`,
      "Messages:",
      messages.length > 0 ? messages : "(none)",
    ].join("\n");
  }

  async runYarn(
    files: string[],
    options: { startNode?: string; inputs?: string[]; autoAdvance?: boolean; timeoutMs?: number } = {},
  ): Promise<string> {
    const resolved = await resolveYarnFiles(files);
    let startNode: string | undefined;
    if (options.startNode !== undefined) {
      startNode = options.startNode.trim();
      if (!START_NODE_RE.test(startNode)) {
        throw new YarnError("startNode must be 1 to 100 letters, numbers, spaces, dots, dashes, or underscores.");
      }
    }
    const inputs = options.inputs ?? [];
    if (!Array.isArray(inputs)) throw new YarnError("inputs must be an array of strings.");
    if (inputs.length > 50) throw new YarnError("inputs must contain 50 items or fewer.");
    for (const input of inputs) {
      if (typeof input !== "string") throw new YarnError("Each input must be a string.");
      if (input.length > 200) throw new YarnError("Each input must be 200 characters or fewer.");
      if (CONTROL_RE.test(input)) throw new YarnError("Inputs must not contain control characters.");
    }
    const timeout = cleanTimeout(options.timeoutMs, this.timeoutMs);
    const args = ["run"];
    if (options.autoAdvance !== false) args.push("--auto-advance");
    if (startNode !== undefined) args.push("--start-node", startNode);
    args.push(...resolved);
    const stdin = inputs.length > 0 ? `${inputs.join("\n")}\n` : "";
    const result = await this.run(args, { cwd: dirname(resolved[0]), input: stdin, timeoutMs: timeout });
    if (result.exitCode !== 0) throw new YarnError(describeFailure(result));
    const output = clip(result.stdout.trim());
    const errors = clip(result.stderr.trim());
    const lines = [
      `Ran: ${resolved.length} file(s)`,
      `Start node: ${startNode ?? "Start"}`,
      `Exit code: ${result.exitCode ?? 0}`,
      "Output:",
      output.length > 0 ? output : "(no output)",
    ];
    if (errors.length > 0) lines.push("Messages:", errors);
    return lines.join("\n");
  }

  async validateProject(files: string[]): Promise<string> {
    const resolved = await resolveYarnFiles(files);
    const tempDir = await mkdtemp(join(tmpdir(), "yarnspinner-mcp-validate-"));
    try {
      const result = await this.run(
        ["compile", "--output-directory", tempDir, "--output-name", "check", ...resolved],
        { cwd: dirname(resolved[0]), timeoutMs: this.timeoutMs },
      );
      const messages = combineOutput(result);
      if (result.timedOut) throw new YarnError("ysc timed out.");
      if (result.exitCode !== 0) {
        throw new YarnError(
          `Yarn validation failed: ${messages.length > 0 ? messages : `ysc exited with code ${result.exitCode ?? "unknown"}.`}`,
        );
      }
      return [
        `Valid: ${resolved.join(", ")}`,
        "Exit code: 0",
        "Messages:",
        messages.length > 0 ? messages : "(no issues)",
      ].join("\n");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }

  async extractLines(
    files: string[],
    outputPath: string,
    options: { columns?: string[]; defaultName?: string; overwrite?: boolean } = {},
  ): Promise<string> {
    const resolved = await resolveYarnFiles(files);
    const out = cleanPath(outputPath, "outputPath");
    if (options.overwrite !== true && (await fileExists(out))) {
      throw new YarnError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
    }
    let columns: string[] | undefined;
    if (options.columns !== undefined) {
      if (!Array.isArray(options.columns) || options.columns.length === 0 || options.columns.length > 12) {
        throw new YarnError("columns must be 1 to 12 names using letters, numbers, or underscores.");
      }
      for (const column of options.columns) {
        if (typeof column !== "string" || !COLUMN_RE.test(column.trim())) {
          throw new YarnError("columns must be 1 to 12 names using letters, numbers, or underscores.");
        }
      }
      columns = options.columns.map((column) => column.trim());
      if (!columns.includes("text") || !columns.includes("id")) {
        throw new YarnError('columns must include "text" and "id".');
      }
    }
    let defaultName: string | undefined;
    if (options.defaultName !== undefined) {
      defaultName = options.defaultName.trim();
      if (defaultName.length === 0 || defaultName.length > 100 || CONTROL_RE.test(defaultName)) {
        throw new YarnError("defaultName must be 1 to 100 characters with no control characters.");
      }
    }
    try {
      await mkdir(dirname(out), { recursive: true });
    } catch (error) {
      throw new YarnError(`Could not create output directory "${dirname(out)}": ${messageOf(error)}`);
    }
    const args = ["extract", ...resolved, "--format", "csv", "--output", out];
    if (columns !== undefined) args.push("--columns", ...columns);
    if (defaultName !== undefined) args.push("--default-name", defaultName);
    const result = await this.run(args, { cwd: dirname(resolved[0]), timeoutMs: this.timeoutMs });
    if (result.exitCode !== 0) throw new YarnError(describeFailure(result));
    if (!(await fileExists(out))) {
      throw new YarnError(`ysc reported success but did not write ${out}.`);
    }
    const info = await stat(out);
    const messages = combineOutput(result);
    return [
      `Extracted: ${resolved.length} file(s)`,
      `Output: ${out}`,
      `Size: ${info.size} bytes`,
      "Messages:",
      messages.length > 0 ? messages : "(none)",
    ].join("\n");
  }
}

interface YarnNode {
  title: string;
  file: string;
  line: number;
  tags?: string;
  contentLines: number;
}

export async function listNodes(files: string[]): Promise<string> {
  const resolved = await resolveYarnFiles(files);
  const nodes: YarnNode[] = [];
  for (const file of resolved) {
    const info = await stat(file);
    if (info.size > 2_000_000) throw new YarnError(`files must be 2 MB or smaller: ${file}`);
    let content: string;
    try {
      content = await readFile(file, "utf8");
    } catch (error) {
      throw new YarnError(`Could not read Yarn file "${file}": ${messageOf(error)}`);
    }
    const rawLines = content.endsWith("\n")
      ? content.slice(0, content.endsWith("\r\n") ? -2 : -1).split(/\r?\n/)
      : content.split(/\r?\n/);
    let current: YarnNode | undefined;
    let bodyOpen = false;
    const label = basename(file);
    const finishNode = () => {
      if (current !== undefined) nodes.push(current);
      current = undefined;
      bodyOpen = false;
    };
    for (let index = 0; index < rawLines.length; index++) {
      const trimmed = rawLines[index].trim();
      if (bodyOpen) {
        if (trimmed === "===") {
          finishNode();
        } else if (trimmed.length > 0 && current !== undefined) {
          current.contentLines++;
        }
        continue;
      }
      const titleMatch = /^title:\s*(.+?)\s*$/i.exec(trimmed);
      if (titleMatch !== null) {
        finishNode();
        current = { title: titleMatch[1], file: label, line: index + 1, contentLines: 0 };
        continue;
      }
      if (trimmed === "---") {
        if (current !== undefined) bodyOpen = true;
        continue;
      }
      if (current !== undefined && current.tags === undefined) {
        const tagsMatch = /^tags:\s*(.*?)\s*$/i.exec(trimmed);
        if (tagsMatch !== null && tagsMatch[1].length > 0) current.tags = tagsMatch[1];
      }
    }
    finishNode();
  }
  if (nodes.length === 0) throw new YarnError(`No Yarn nodes found in: ${resolved.join(", ")}.`);
  const lines: string[] = [`Files: ${resolved.length}`, `Nodes (${nodes.length}):`];
  nodes.forEach((node, index) => {
    const tags = node.tags !== undefined ? ` | tags: ${node.tags}` : "";
    lines.push(`${index + 1}. ${node.title} (${node.file} line ${node.line})${tags} | content lines: ${node.contentLines}`);
  });
  return lines.join("\n");
}
