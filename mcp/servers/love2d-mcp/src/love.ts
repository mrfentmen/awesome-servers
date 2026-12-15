import { spawn } from "node:child_process";
import { deflateRawSync } from "node:zlib";
import { lstat, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";

export class LoveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoveError";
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

export interface LoveClientOptions {
  binary?: string;
  timeoutMs?: number;
  runner?: CliRunner;
}

export const DOC_TOPICS = ["audio", "callbacks", "conf", "filesystem", "graphics", "input", "packaging", "physics", "timer"] as const;

const DOCS: Record<string, string> = {
  callbacks: [
    "love.load(args) runs once at startup.",
    "love.update(dt) runs every frame; dt is the time step in seconds.",
    "love.draw() draws the frame.",
    "love.keypressed(key, scancode, isrepeat) and love.mousepressed(x, y, button, istouch, presses) handle input events.",
    "love.resize(w, h) runs when the window changes size.",
    "love.quit() runs before the game closes.",
  ].join("\n"),
  graphics: [
    "love.graphics.setColor(r, g, b, a) sets the draw color; values are 0 to 1.",
    "love.graphics.clear() clears the screen.",
    'love.graphics.rectangle(mode, x, y, w, h) draws a rectangle; mode is "fill" or "line".',
    "love.graphics.circle(mode, x, y, radius) draws a circle.",
    "love.graphics.print(text, x, y) draws text; love.graphics.printf wraps text.",
    "love.graphics.newImage(path), love.graphics.newFont(size), and love.graphics.newCanvas(w, h) create reusable objects.",
  ].join("\n"),
  input: [
    'love.keyboard.isDown(key) checks held keys, for example love.keyboard.isDown("space").',
    "love.keyboard.isScancodeDown(scancode) checks physical keys.",
    "love.mouse.getPosition() returns x, y; love.mouse.getX() and love.mouse.getY() return one axis.",
    "love.mouse.isDown(button) checks held mouse buttons.",
    "love.touch.getTouches() and love.touch.getPosition(id) handle touch input.",
    "Use love.keypressed and love.mousepressed for edge-triggered input.",
  ].join("\n"),
  audio: [
    'local src = love.audio.newSource("sound.ogg", "static") loads a sound effect; use "stream" for long music.',
    "src:play(), src:pause(), src:stop(), src:setVolume(0.5), and src:setLooping(true) control playback.",
    "love.audio.play(src) plays a source.",
    "love.audio.setVolume(0.8) sets the master volume.",
    "love.audio.getActiveSourceCount() reports playing sources.",
  ].join("\n"),
  filesystem: [
    "love.filesystem.read(name) and love.filesystem.write(name, data) read and write files in the save directory.",
    "love.filesystem.getInfo(path) returns a table with type and size, or nil.",
    "love.filesystem.load(path) loads a Lua file from the game.",
    "love.filesystem.getSaveDirectory() returns the save folder path.",
    "love.filesystem.getSource() returns the game folder or .love path.",
    "Files inside the .love archive are read-only; write to the save directory.",
  ].join("\n"),
  timer: [
    "love.timer.getDelta() returns the last frame time in seconds.",
    "love.timer.getTime() returns seconds since startup.",
    "love.timer.step() advances the timer and returns dt.",
    "love.timer.sleep(seconds) pauses the program.",
    "Prefer the dt argument of love.update(dt) over calling getDelta inside update.",
  ].join("\n"),
  physics: [
    'local world = love.physics.newWorld(0, 9.81 * 64, true) creates a world; gravity is in pixels per second squared.',
    'local body = love.physics.newBody(world, x, y, "dynamic") creates a body.',
    "local shape = love.physics.newRectangleShape(w, h) or love.physics.newCircleShape(radius) creates a shape.",
    "local fixture = love.physics.newFixture(body, shape, 1) attaches a shape to a body.",
    "world:update(dt) steps the simulation; world:setCallbacks(beginContact, endContact) handles collisions.",
    'In love.draw, use love.graphics.polygon("line", body:getWorldPoints(shape:getPoints())).',
  ].join("\n"),
  conf: [
    "conf.lua defines function love.conf(t).",
    "t.identity sets the save folder name.",
    't.version sets the LÖVE version, for example "11.4".',
    "t.window.width and t.window.height set the window size in pixels.",
    "t.window.title sets the window title.",
    "t.window.fullscreen, t.window.resizable, and t.window.vsync toggle window options.",
    "t.modules.joystick = false disables modules you do not use.",
  ].join("\n"),
  packaging: [
    "A .love file is a ZIP archive with main.lua at its root.",
    "package_love packs a project folder into a .love file for you.",
    "Run a folder with love projectDir or run a .love file with love game.love.",
    "Keep main.lua at the top level and put extra code in subfolders.",
    "Files inside the .love archive are read-only at runtime; use love.filesystem.write for saves.",
    "Exclude .git folders; the packer skips them automatically.",
  ].join("\n"),
};

const CONTROL_RE = /[\u0000-\u001f]/;
const MAX_OUTPUT_CHARS = 200_000;
const MAX_FILES = 5000;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
const ZIP_DATE = 20513;
const ZIP_TIME = 0;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new LoveError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new LoveError(`${label} must not contain control characters.`);
  return resolve(cleaned);
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new LoveError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new LoveError(`${label} is not a file: ${path}`);
  return path;
}

async function requireDir(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new LoveError(`${label} not found: ${path}`);
  }
  if (!info.isDirectory()) throw new LoveError(`${label} is not a directory: ${path}`);
  return path;
}

async function requireProjectPath(value: string): Promise<{ path: string; kind: "directory" | "love" }> {
  const path = cleanPath(value, "projectPath");
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new LoveError(`projectPath not found: ${path}`);
  }
  if (info.isDirectory()) return { path, kind: "directory" };
  if (info.isFile() && extname(path).toLowerCase() === ".love") return { path, kind: "love" };
  throw new LoveError(`Unsupported project file (expected a folder or .love archive): ${path}`);
}

function cleanTimeout(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 100 || value > 60_000) {
    throw new LoveError("timeoutMs must be an integer from 100 to 60000.");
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
        fail(
          new LoveError(
            `Could not run "${command}": binary not found. Install LÖVE from https://love2d.org/ or set LOVE_BIN.`,
          ),
        );
        return;
      }
      fail(new LoveError(`Could not run "${command}": ${error.message}`));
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
  const output = combineOutput(result);
  return `love exited with code ${result.exitCode ?? "unknown"}${output.length > 0 ? `: ${output}` : "."}`;
}

export class LoveClient {
  private readonly binary: string;
  private readonly timeoutMs: number;
  private readonly runner: CliRunner;

  constructor(options: LoveClientOptions = {}) {
    const fromEnv = process.env.LOVE_BIN?.trim();
    this.binary = options.binary?.trim() || fromEnv || "love";
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.runner = options.runner ?? defaultRunner;
  }

  async runGame(gamePath: string, args: string[] = [], timeoutMs?: number): Promise<string> {
    const target = cleanPath(gamePath, "gamePath");
    let info;
    try {
      info = await stat(target);
    } catch {
      throw new LoveError(`gamePath not found: ${target}`);
    }
    let cwd: string;
    if (info.isDirectory()) cwd = target;
    else if (info.isFile() && extname(target).toLowerCase() === ".love") cwd = dirname(target);
    else throw new LoveError("gamePath must be a folder or a .love file.");
    if (!Array.isArray(args)) throw new LoveError("args must be an array of strings.");
    if (args.length > 20) throw new LoveError("args must contain 20 items or fewer.");
    for (const arg of args) {
      if (typeof arg !== "string") throw new LoveError("Each argument must be a string.");
      if (arg.length > 200) throw new LoveError("Each argument must be 200 characters or fewer.");
      if (CONTROL_RE.test(arg)) throw new LoveError("Arguments must not contain control characters.");
    }
    const timeout = cleanTimeout(timeoutMs, Math.min(this.timeoutMs, 10_000));
    let result: RunResult;
    try {
      result = await this.runner(this.binary, [target, ...args], { cwd, timeoutMs: timeout });
    } catch (error) {
      if (error instanceof LoveError) throw error;
      throw new LoveError(`Could not run "${this.binary}": ${messageOf(error)}`);
    }
    const output = clip(combineOutput(result));
    if (!result.timedOut && result.exitCode !== 0) throw new LoveError(describeFailure(result));
    const status = result.timedOut ? `stopped after ${timeout} ms timeout` : "exited";
    return [
      `Ran: ${target}`,
      `Exit code: ${result.exitCode === null ? "none" : String(result.exitCode)}`,
      `Status: ${status}`,
      "Output:",
      output.length > 0 ? output : "(no output)",
    ].join("\n");
  }

  async packageLove(projectDir: string, outputPath?: string, overwrite = false): Promise<string> {
    const dir = await requireDir(projectDir, "projectDir");
    let out: string;
    if (outputPath === undefined) out = `${dir}.love`;
    else out = cleanPath(outputPath, "outputPath");
    const mainPath = join(dir, "main.lua");
    try {
      const mainInfo = await stat(mainPath);
      if (!mainInfo.isFile()) throw new Error("not a file");
    } catch {
      throw new LoveError(`Project must contain main.lua at its root: ${dir}`);
    }
    if (overwrite !== true) {
      try {
        const existing = await stat(out);
        if (existing.isFile() || existing.isDirectory()) {
          throw new LoveError(`Output file already exists: ${out} (pass overwrite true to replace it).`);
        }
      } catch (error) {
        if (error instanceof LoveError) throw error;
      }
    }
    const files = await collectFiles(dir, out);
    const entries: { rel: string; data: Buffer }[] = [];
    for (const file of files) {
      let data: Buffer;
      try {
        data = await readFile(file.abs);
      } catch (error) {
        throw new LoveError(`Could not read "${file.rel}": ${messageOf(error)}`);
      }
      entries.push({ rel: file.rel, data });
    }
    const zip = buildZip(entries);
    try {
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, zip);
    } catch (error) {
      throw new LoveError(`Could not write "${out}": ${messageOf(error)}`);
    }
    return [
      `Packed: ${dir}`,
      `Output: ${out}`,
      `Size: ${zip.length} bytes`,
      `Files: ${entries.length}`,
    ].join("\n");
  }

  async inspectProject(projectPath: string): Promise<string> {
    const target = await requireProjectPath(projectPath);
    const lines: string[] = [`Project: ${target.path}`];
    if (target.kind === "love") {
      const info = await stat(target.path);
      if (info.size > MAX_TOTAL_BYTES) throw new LoveError("projectPath must be 200 MB or smaller.");
      const buffer = await readFile(target.path);
      const entries = readZipEntries(buffer).filter((entry) => !entry.name.endsWith("/"));
      const luaFiles = entries.filter((entry) => entry.name.toLowerCase().endsWith(".lua")).length;
      const totalSize = entries.reduce((sum, entry) => sum + entry.size, 0);
      const hasMain = entries.some((entry) => entry.name === "main.lua");
      lines.push(
        "Type: .love archive",
        `main.lua: ${hasMain ? "yes" : "no"}`,
        `Files: ${entries.length}`,
        `Total size: ${totalSize} bytes (uncompressed)`,
        `Lua files: ${luaFiles}`,
      );
      return lines.join("\n");
    }
    const entries = (await readdir(target.path, { withFileTypes: true })).filter((entry) => entry.name !== ".git");
    entries.sort((a, b) => a.name.localeCompare(b.name));
    const topLevel = entries.map((entry) => `${entry.name}${entry.isDirectory() ? "/" : ""}`);
    let topList = topLevel.slice(0, 30).join(", ");
    if (topLevel.length > 30) topList += `, ... ${topLevel.length - 30} more`;
    const files = await collectFiles(target.path);
    const luaFiles = files.filter((file) => file.rel.toLowerCase().endsWith(".lua")).length;
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    const hasMain = files.some((file) => file.rel === "main.lua");
    const hasConf = files.some((file) => file.rel === "conf.lua");
    lines.push(
      "Type: directory",
      `main.lua: ${hasMain ? "yes" : "no"}`,
      `conf.lua: ${hasConf ? "yes" : "no"}`,
      `Files: ${files.length}`,
      `Total size: ${totalSize} bytes`,
      `Lua files: ${luaFiles}`,
      `Top level: ${topList.length > 0 ? topList : "(empty)"}`,
    );
    if (hasConf) {
      let confText: string;
      try {
        confText = await readFile(join(target.path, "conf.lua"), "utf8");
      } catch {
        confText = "";
      }
      const identity = extractString(confText, /t\.identity\s*=\s*["']([^"']+)["']/);
      const title = extractString(confText, /t\.title\s*=\s*["']([^"']+)["']/);
      const version = extractString(confText, /t\.version\s*=\s*["']([^"']+)["']/);
      const width = extractString(confText, /t\.window\.width\s*=\s*(\d+)/);
      const height = extractString(confText, /t\.window\.height\s*=\s*(\d+)/);
      const fullscreen = extractString(confText, /t\.window\.fullscreen\s*=\s*(true|false)/);
      if (identity !== undefined) lines.push(`Identity: ${identity}`);
      if (title !== undefined) lines.push(`Title: ${title}`);
      if (version !== undefined) lines.push(`Version: ${version}`);
      if (width !== undefined && height !== undefined) lines.push(`Window: ${width}x${height}`);
      if (fullscreen !== undefined) lines.push(`Fullscreen: ${fullscreen}`);
    }
    return lines.join("\n");
  }

  async validateProject(projectPath: string): Promise<string> {
    const target = await requireProjectPath(projectPath);
    const warnings: string[] = [];
    if (target.kind === "love") {
      const info = await stat(target.path);
      if (info.size > MAX_TOTAL_BYTES) throw new LoveError("projectPath must be 200 MB or smaller.");
      const buffer = await readFile(target.path);
      let entries: ZipEntry[];
      try {
        entries = readZipEntries(buffer);
      } catch (error) {
        if (error instanceof LoveError) throw new LoveError(`Project validation failed: ${error.message}`);
        throw new LoveError(`Project validation failed: ${messageOf(error)}`);
      }
      const mainEntry = entries.find((entry) => entry.name === "main.lua");
      if (mainEntry === undefined) throw new LoveError("Project validation failed: main.lua not found in .love archive.");
      if (mainEntry.size === 0) throw new LoveError("Project validation failed: main.lua is empty.");
      return [
        `Valid: ${target.path}`,
        "Type: .love archive",
        "main.lua: present",
        `Warnings (${warnings.length}):`,
        warnings.length > 0 ? warnings.map((item) => `- ${item}`).join("\n") : "(none)",
      ].join("\n");
    }
    const mainPath = join(target.path, "main.lua");
    let mainText: string;
    try {
      const mainInfo = await stat(mainPath);
      if (!mainInfo.isFile()) throw new Error("not a file");
      if (mainInfo.size === 0) throw new LoveError("Project validation failed: main.lua is empty.");
      const buffer = await readFile(mainPath);
      if (buffer.includes(0)) throw new LoveError("Project validation failed: main.lua looks like a binary file.");
      mainText = buffer.toString("utf8");
    } catch (error) {
      if (error instanceof LoveError) throw error;
      throw new LoveError("Project validation failed: main.lua not found at the project root.");
    }
    if (mainText.trim().length === 0) throw new LoveError("Project validation failed: main.lua is empty.");
    const files = await collectFiles(target.path);
    for (const file of files) {
      if (file.rel === "main.lua") continue;
      if (file.rel === "conf.lua") {
        const confBuffer = await readFile(file.abs);
        if (confBuffer.includes(0)) {
          warnings.push("conf.lua looks like a binary file.");
          continue;
        }
        const confText = confBuffer.toString("utf8");
        if (confText.trim().length === 0) {
          warnings.push("conf.lua is empty.");
        } else if (!/function\s+love\.conf\s*\(/.test(confText)) {
          warnings.push("conf.lua has no love.conf function.");
        }
        continue;
      }
      if (!file.rel.toLowerCase().endsWith(".lua")) continue;
      const buffer = await readFile(file.abs);
      if (buffer.includes(0)) warnings.push(`${file.rel} looks like a binary file.`);
    }
    return [
      `Valid: ${target.path}`,
      "Type: directory",
      "main.lua: present",
      `Warnings (${warnings.length}):`,
      warnings.length > 0 ? warnings.map((item) => `- ${item}`).join("\n") : "(none)",
    ].join("\n");
  }
}

function extractString(text: string, pattern: RegExp): string | undefined {
  const match = pattern.exec(text);
  return match === null ? undefined : match[1];
}

interface CollectedFile {
  abs: string;
  rel: string;
  size: number;
}

async function collectFiles(root: string, excludeAbs?: string): Promise<CollectedFile[]> {
  const out: CollectedFile[] = [];
  let total = 0;
  const walk = async (dir: string, prefix: string): Promise<void> => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (error) {
      throw new LoveError(`Could not read folder "${dir}": ${messageOf(error)}`);
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === ".git") continue;
      const abs = join(dir, entry.name);
      const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (excludeAbs !== undefined && abs === excludeAbs) continue;
      if (entry.isSymbolicLink()) throw new LoveError(`Symbolic links are not packed: ${rel}`);
      if (entry.isDirectory()) {
        await walk(abs, rel);
        continue;
      }
      if (!entry.isFile()) continue;
      if (out.length >= MAX_FILES) throw new LoveError(`Project has more than ${MAX_FILES} files.`);
      const info = await lstat(abs);
      if (info.size > MAX_FILE_BYTES) throw new LoveError(`File is larger than 50 MB: ${rel}`);
      total += info.size;
      if (total > MAX_TOTAL_BYTES) throw new LoveError("Project is larger than 200 MB.");
      out.push({ abs, rel, size: info.size });
    }
  };
  await walk(root, "");
  return out;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let value = i;
    for (let k = 0; k < 8; k++) value = (value & 1) !== 0 ? (0xedb88320 ^ (value >>> 1)) >>> 0 : value >>> 1;
    table[i] = value >>> 0;
  }
  return table;
})();

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = (CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)) >>> 0;
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files: { rel: string; data: Buffer }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.rel, "utf8");
    if (name.length > 65535) throw new LoveError(`Path is too long for a .love archive: ${file.rel}`);
    const crc = crc32(file.data);
    const compressed = deflateRawSync(file.data, { level: 6 });
    const method = compressed.length < file.data.length ? 8 : 0;
    const body = method === 8 ? compressed : file.data;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(ZIP_TIME, 10);
    local.writeUInt16LE(ZIP_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, body);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(ZIP_TIME, 12);
    central.writeUInt16LE(ZIP_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);
    offset += local.length + name.length + body.length;
  }
  const centralBuffer = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralBuffer, eocd]);
}

interface ZipEntry {
  name: string;
  size: number;
}

function readZipEntries(buffer: Buffer): ZipEntry[] {
  if (buffer.length < 22) throw new LoveError("Could not read .love archive: file is too small to be a ZIP.");
  let eocd = -1;
  const lowest = Math.max(0, buffer.length - 22 - 65535);
  for (let i = buffer.length - 22; i >= lowest; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new LoveError("Could not read .love archive: ZIP end record not found.");
  const total = buffer.readUInt16LE(eocd + 10);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];
  let pointer = centralOffset;
  for (let i = 0; i < total; i++) {
    if (pointer + 46 > buffer.length || buffer.readUInt32LE(pointer) !== 0x02014b50) {
      throw new LoveError("Could not read .love archive: ZIP central directory is damaged.");
    }
    const uncompressedSize = buffer.readUInt32LE(pointer + 24);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    if (pointer + 46 + nameLength > buffer.length) {
      throw new LoveError("Could not read .love archive: ZIP entry name is cut off.");
    }
    const name = buffer.subarray(pointer + 46, pointer + 46 + nameLength).toString("utf8");
    entries.push({ name, size: uncompressedSize });
    pointer += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

export async function readDocs(topic: string): Promise<string> {
  const cleaned = topic.trim();
  if (!(DOC_TOPICS as readonly string[]).includes(cleaned)) {
    throw new LoveError(`Unknown topic "${cleaned}". Allowed topics: ${DOC_TOPICS.join(", ")}.`);
  }
  return `Love2D docs: ${cleaned}\n${DOCS[cleaned]}`;
}

