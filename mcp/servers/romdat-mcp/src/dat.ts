import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";

export class RomdatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RomdatError";
  }
}

export interface DatRom {
  name: string;
  size?: number;
  crc32?: string;
  md5?: string;
  sha1?: string;
  status?: string;
}

export interface DatGame {
  name: string;
  description?: string;
  cloneOf?: string;
  roms: DatRom[];
}

export interface DatFile {
  path: string;
  name?: string;
  description?: string;
  version?: string;
  date?: string;
  author?: string;
  homepage?: string;
  url?: string;
  games: DatGame[];
  romCount: number;
  totalSize: number;
}

export interface FileHashes {
  path: string;
  size: number;
  crc32: string;
  md5: string;
  sha1: string;
  sha256: string;
}

export type ReportFormat = "markdown" | "json";

interface EntryRef {
  gameIndex: number;
  romIndex: number;
  game: DatGame;
  rom: DatRom;
  matchedBy: string[];
}

interface ScanResult {
  dat: DatFile;
  romDirectory: string;
  files: string[];
  matched: { file: string; game: DatGame; rom: DatRom; matchedBy: string[] }[];
  missing: { game: DatGame; rom: DatRom }[];
  extraFiles: string[];
}

const CONTROL_RE = /[\u0000-\u001f]/;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Update(state: number, buf: Buffer): number {
  let c = state >>> 0;
  for (let i = 0; i < buf.length; i++) {
    c = (CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)) >>> 0;
  }
  return c >>> 0;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new RomdatError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new RomdatError(`${label} must not contain control characters.`);
  return cleaned;
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new RomdatError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new RomdatError(`${label} is not a file: ${path}`);
  return path;
}

async function requireDirectory(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new RomdatError(`${label} not found: ${path}`);
  }
  if (!info.isDirectory()) throw new RomdatError(`${label} is not a directory: ${path}`);
  return path;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_:][A-Za-z0-9_:.-]*)\s*=\s*"([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    const key = match[1].toLowerCase();
    if (!(key in attrs)) attrs[key] = decodeEntities(match[2]);
  }
  return attrs;
}

function tagText(block: string, tag: string): string | undefined {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = re.exec(block);
  if (match === null) return undefined;
  const value = decodeEntities(match[1].replace(/<[^>]*>/g, "")).trim();
  return value === "" ? undefined : value;
}

function parseDatContent(content: string, path: string): DatFile {
  const headerMatch = /<header\b[^>]*>([\s\S]*?)<\/header>/i.exec(content);
  const header = headerMatch === null ? "" : headerMatch[1];
  const games: DatGame[] = [];
  let romCount = 0;
  let totalSize = 0;
  const gameRe = /<(game|machine)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
  let match: RegExpExecArray | null;
  while ((match = gameRe.exec(content)) !== null) {
    const attrs = parseAttrs(match[2]);
    const name = attrs.name?.trim();
    if (name === undefined || name === "") continue;
    const body = match[3] ?? "";
    const description = tagText(body, "description") ?? tagText(body, "name");
    const cloneOf = attrs.cloneof?.trim();
    const roms: DatRom[] = [];
    const romRe = /<rom\b([^>]*?)(?:\/>|>([\s\S]*?)<\/rom>)/gi;
    let romMatch: RegExpExecArray | null;
    while ((romMatch = romRe.exec(body)) !== null) {
      const r = parseAttrs(romMatch[1]);
      const romName = r.name?.trim();
      if (romName === undefined || romName === "") continue;
      const rom: DatRom = { name: romName };
      const size = r.size?.trim();
      if (size !== undefined && /^\d+$/.test(size)) rom.size = Number(size);
      const crc = r.crc?.trim().toLowerCase();
      if (crc !== undefined && crc !== "") rom.crc32 = crc;
      const md5 = r.md5?.trim().toLowerCase();
      if (md5 !== undefined && md5 !== "") rom.md5 = md5;
      const sha1 = r.sha1?.trim().toLowerCase();
      if (sha1 !== undefined && sha1 !== "") rom.sha1 = sha1;
      const status = r.status?.trim();
      if (status !== undefined && status !== "") rom.status = status;
      roms.push(rom);
      romCount += 1;
      if (rom.size !== undefined) totalSize += rom.size;
    }
    const game: DatGame = { name, roms };
    if (description !== undefined) game.description = description;
    if (cloneOf !== undefined && cloneOf !== "") game.cloneOf = cloneOf;
    games.push(game);
  }
  if (games.length === 0) {
    if (/<datafile\b/i.test(content)) throw new RomdatError(`No game entries found in DAT file: ${path}`);
    throw new RomdatError(`DAT file is not valid Logiqx XML: missing <datafile> and game entries (${path}).`);
  }
  const dat: DatFile = { path, games, romCount, totalSize };
  const headerFields: [keyof DatFile, string][] = [
    ["name", "name"],
    ["description", "description"],
    ["version", "version"],
    ["date", "date"],
    ["author", "author"],
    ["homepage", "homepage"],
    ["url", "url"],
  ];
  for (const [key, tag] of headerFields) {
    const value = tagText(header, tag);
    if (value !== undefined) (dat as unknown as Record<string, unknown>)[key] = value;
  }
  return dat;
}

async function loadDat(datPath: string): Promise<DatFile> {
  const path = await requireFile(datPath, "DAT file");
  let content: string;
  try {
    content = await readFile(path, "utf8");
  } catch (error) {
    throw new RomdatError(`Could not read DAT file "${path}": ${messageOf(error)}`);
  }
  return parseDatContent(content, path);
}

export async function computeHashes(filePath: string): Promise<FileHashes> {
  const path = await requireFile(filePath, "File");
  const md5 = createHash("md5");
  const sha1 = createHash("sha1");
  const sha256 = createHash("sha256");
  let size = 0;
  let crc = 0xffffffff;
  try {
    for await (const chunk of createReadStream(path)) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      md5.update(buf);
      sha1.update(buf);
      sha256.update(buf);
      crc = crc32Update(crc, buf);
    }
  } catch (error) {
    throw new RomdatError(`Could not read file "${path}": ${messageOf(error)}`);
  }
  return {
    path,
    size,
    crc32: ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, "0"),
    md5: md5.digest("hex"),
    sha1: sha1.digest("hex"),
    sha256: sha256.digest("hex"),
  };
}

function findMatches(dat: DatFile, hashes: FileHashes): EntryRef[] {
  const matches: EntryRef[] = [];
  dat.games.forEach((game, gameIndex) => {
    game.roms.forEach((rom, romIndex) => {
      if (rom.size !== undefined && rom.size !== hashes.size) return;
      const matchedBy: string[] = [];
      if (rom.sha1 !== undefined && rom.sha1 === hashes.sha1) matchedBy.push("sha1");
      if (rom.md5 !== undefined && rom.md5 === hashes.md5) matchedBy.push("md5");
      if (rom.crc32 !== undefined && rom.crc32 === hashes.crc32) matchedBy.push("crc32");
      if (matchedBy.length > 0) matches.push({ gameIndex, romIndex, game, rom, matchedBy });
    });
  });
  return matches;
}

function romsLabel(count: number): string {
  return `${count} ROM${count === 1 ? "" : "s"}`;
}

export async function parseDat(datPath: string): Promise<string> {
  const dat = await loadDat(datPath);
  const lines: string[] = [`DAT: ${dat.name ?? basename(dat.path)}`];
  if (dat.description !== undefined) lines.push(`Description: ${dat.description}`);
  if (dat.version !== undefined) lines.push(`Version: ${dat.version}`);
  if (dat.date !== undefined) lines.push(`Date: ${dat.date}`);
  if (dat.author !== undefined) lines.push(`Author: ${dat.author}`);
  if (dat.homepage !== undefined) lines.push(`Homepage: ${dat.homepage}`);
  if (dat.url !== undefined) lines.push(`URL: ${dat.url}`);
  lines.push(`Games: ${dat.games.length}`);
  lines.push(`ROM entries: ${dat.romCount}`);
  lines.push(`Total ROM size: ${dat.totalSize} bytes`);
  lines.push("Sample games:");
  for (const game of dat.games.slice(0, 10)) lines.push(`- ${game.name} (${romsLabel(game.roms.length)})`);
  if (dat.games.length > 10) lines.push(`... ${dat.games.length - 10} more`);
  return lines.join("\n");
}

export async function hashFile(filePath: string): Promise<string> {
  const hashes = await computeHashes(filePath);
  return [
    `File: ${hashes.path}`,
    `Size: ${hashes.size} bytes`,
    `CRC32: ${hashes.crc32}`,
    `MD5: ${hashes.md5}`,
    `SHA1: ${hashes.sha1}`,
    `SHA256: ${hashes.sha256}`,
  ].join("\n");
}

export async function verifyFile(datPath: string, filePath: string): Promise<string> {
  const dat = await loadDat(datPath);
  const hashes = await computeHashes(filePath);
  const matches = findMatches(dat, hashes);
  const lines: string[] = [`File: ${hashes.path}`, `Size: ${hashes.size} bytes`, `DAT: ${dat.name ?? dat.path}`];
  if (matches.length === 0) {
    lines.push("Result: NO MATCH");
    const sizeMatches = dat.games.reduce(
      (sum, game) => sum + game.roms.filter((rom) => rom.size === hashes.size).length,
      0,
    );
    if (sizeMatches > 0) {
      lines.push(`Size matches ${sizeMatches} ROM ${sizeMatches === 1 ? "entry" : "entries"}, but no hash matched.`);
    } else {
      lines.push("No ROM entry in this DAT matches the file size or hashes.");
    }
    return lines.join("\n");
  }
  lines.push(`Result: MATCH (${matches.length} ${matches.length === 1 ? "entry" : "entries"})`);
  for (const match of matches.slice(0, 10)) {
    lines.push(`Game: ${match.game.name}`);
    lines.push(`ROM: ${match.rom.name}`);
    lines.push(`Matched by: ${match.matchedBy.join(", ")}`);
  }
  if (matches.length > 10) lines.push(`... ${matches.length - 10} more matches`);
  return lines.join("\n");
}

export async function identifyFile(filePath: string, datPath: string): Promise<string> {
  const rawDat = cleanPath(datPath, "datPath");
  const hashes = await computeHashes(filePath);
  let info;
  try {
    info = await stat(rawDat);
  } catch {
    throw new RomdatError(`DAT path not found: ${rawDat}`);
  }
  let datFiles: string[];
  if (info.isDirectory()) {
    const entries = await readdir(rawDat, { withFileTypes: true });
    datFiles = entries
      .filter((entry) => entry.isFile() && [".dat", ".xml"].includes(extname(entry.name).toLowerCase()))
      .map((entry) => join(rawDat, entry.name))
      .sort();
    if (datFiles.length === 0) throw new RomdatError(`No .dat or .xml files found in directory: ${rawDat}`);
  } else if (info.isFile()) {
    datFiles = [rawDat];
  } else {
    throw new RomdatError(`DAT path is not a file or directory: ${rawDat}`);
  }
  const lines: string[] = [`File: ${hashes.path}`, `Size: ${hashes.size} bytes`];
  const found: { dat: DatFile; file: string; match: EntryRef }[] = [];
  for (const file of datFiles) {
    const dat = await loadDat(file);
    const matches = findMatches(dat, hashes);
    if (matches.length > 0) found.push({ dat, file, match: matches[0] });
  }
  if (found.length === 0) {
    lines.push("Result: NO MATCH");
    lines.push(`No DAT in ${datFiles.length} ${datFiles.length === 1 ? "file" : "files"} matched the file hashes.`);
    return lines.join("\n");
  }
  const first = found[0];
  lines.push("Result: MATCH");
  lines.push(`Game: ${first.match.game.name}`);
  lines.push(`ROM: ${first.match.rom.name}`);
  lines.push(`Matched by: ${first.match.matchedBy.join(", ")}`);
  lines.push(`DAT: ${first.dat.name ?? basename(first.file)} (${first.file})`);
  if (found.length > 1) lines.push(`Other DAT files with a match: ${found.length - 1}`);
  return lines.join("\n");
}

async function walkFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined) break;
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch (error) {
      throw new RomdatError(`Could not read directory "${current}": ${messageOf(error)}`);
    }
    for (const entry of entries) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) out.push(full);
    }
  }
  return out.sort();
}

async function scanDirectory(datPath: string, romDirectory: string): Promise<ScanResult> {
  const dat = await loadDat(datPath);
  const dir = await requireDirectory(romDirectory, "ROM directory");
  const files = await walkFiles(dir);
  const matchedKeys = new Set<string>();
  const matched: ScanResult["matched"] = [];
  const extraFiles: string[] = [];
  for (const file of files) {
    const hashes = await computeHashes(file);
    const matches = findMatches(dat, hashes);
    const rel = relative(dir, file);
    if (matches.length === 0) {
      extraFiles.push(rel);
      continue;
    }
    for (const m of matches) {
      const key = `${m.gameIndex}:${m.romIndex}`;
      if (matchedKeys.has(key)) continue;
      matchedKeys.add(key);
      matched.push({ file: rel, game: m.game, rom: m.rom, matchedBy: m.matchedBy });
    }
  }
  const missing: ScanResult["missing"] = [];
  dat.games.forEach((game, gameIndex) => {
    game.roms.forEach((rom, romIndex) => {
      if (!matchedKeys.has(`${gameIndex}:${romIndex}`)) missing.push({ game, rom });
    });
  });
  return { dat, romDirectory: dir, files, matched, missing, extraFiles };
}

export async function findMissing(datPath: string, romDirectory: string, limit = 50): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new RomdatError("limit must be an integer from 1 to 500.");
  }
  const scan = await scanDirectory(datPath, romDirectory);
  const lines: string[] = [
    `DAT: ${scan.dat.name ?? scan.dat.path}`,
    `ROM directory: ${scan.romDirectory}`,
    `Files scanned: ${scan.files.length}`,
    `Matched ROMs: ${scan.matched.length} of ${scan.dat.romCount}`,
    `Missing ROMs: ${scan.missing.length}`,
    `Extra files not in DAT: ${scan.extraFiles.length}`,
  ];
  if (scan.missing.length === 0) {
    lines.push("All DAT ROM entries matched a file.");
    return lines.join("\n");
  }
  lines.push("Missing list:");
  for (const item of scan.missing.slice(0, limit)) {
    lines.push(`- ${item.game.name} | ${item.rom.name}${item.rom.size !== undefined ? ` | ${item.rom.size} bytes` : ""}`);
  }
  if (scan.missing.length > limit) {
    lines.push(`... ${scan.missing.length - limit} more missing. Raise limit or use export_report.`);
  }
  return lines.join("\n");
}

export async function exportReport(
  datPath: string,
  romDirectory: string,
  outputPath: string,
  format = "markdown",
): Promise<string> {
  const fmt = format.trim().toLowerCase();
  if (fmt !== "markdown" && fmt !== "json") {
    throw new RomdatError('format must be "markdown" or "json".');
  }
  const out = cleanPath(outputPath, "outputPath");
  const datClean = cleanPath(datPath, "datPath");
  if (resolve(out) === resolve(datClean)) {
    throw new RomdatError("Refusing to overwrite the DAT file with a report.");
  }
  try {
    const outInfo = await stat(out);
    if (outInfo.isDirectory()) throw new RomdatError(`outputPath is a directory: ${out}`);
  } catch (error) {
    if (error instanceof RomdatError) throw error;
  }
  const scan = await scanDirectory(datPath, romDirectory);
  const report = {
    dat: {
      path: scan.dat.path,
      name: scan.dat.name ?? null,
      description: scan.dat.description ?? null,
      version: scan.dat.version ?? null,
      date: scan.dat.date ?? null,
    },
    romDirectory: scan.romDirectory,
    summary: {
      games: scan.dat.games.length,
      romEntries: scan.dat.romCount,
      filesScanned: scan.files.length,
      matchedRoms: scan.matched.length,
      missingRoms: scan.missing.length,
      extraFiles: scan.extraFiles.length,
    },
    matched: scan.matched.map((item) => ({
      file: item.file,
      game: item.game.name,
      rom: item.rom.name,
      matchedBy: item.matchedBy,
    })),
    missing: scan.missing.map((item) => ({
      game: item.game.name,
      rom: item.rom.name,
      size: item.rom.size ?? null,
    })),
    extraFiles: scan.extraFiles,
  };
  let text: string;
  if (fmt === "json") {
    text = `${JSON.stringify(report, null, 2)}\n`;
  } else {
    const md: string[] = ["# ROM DAT verification report", ""];
    md.push(`- DAT: ${report.dat.name ?? report.dat.path}`);
    md.push(`- DAT file: ${report.dat.path}`);
    if (report.dat.version !== null) md.push(`- Version: ${report.dat.version}`);
    if (report.dat.date !== null) md.push(`- Date: ${report.dat.date}`);
    md.push(`- ROM directory: ${report.romDirectory}`);
    md.push(`- Games: ${report.summary.games}`);
    md.push(`- ROM entries: ${report.summary.romEntries}`);
    md.push(`- Files scanned: ${report.summary.filesScanned}`);
    md.push(`- Matched ROMs: ${report.summary.matchedRoms}`);
    md.push(`- Missing ROMs: ${report.summary.missingRoms}`);
    md.push(`- Extra files: ${report.summary.extraFiles}`);
    md.push("", "## Matched ROMs", "");
    if (report.matched.length === 0) md.push("None.");
    for (const item of report.matched) {
      md.push(`- ${item.file} -> ${item.game} / ${item.rom} (${item.matchedBy.join(", ")})`);
    }
    md.push("", "## Missing ROMs", "");
    if (report.missing.length === 0) md.push("None.");
    for (const item of report.missing) {
      md.push(`- ${item.game} / ${item.rom}${item.size !== null ? ` (${item.size} bytes)` : ""}`);
    }
    md.push("", "## Extra files", "");
    if (report.extraFiles.length === 0) md.push("None.");
    for (const file of report.extraFiles) md.push(`- ${file}`);
    text = `${md.join("\n")}\n`;
  }
  try {
    await writeFile(out, text, "utf8");
  } catch (error) {
    throw new RomdatError(`Could not write report "${out}": ${messageOf(error)}`);
  }
  return [
    `Report written: ${out} (${fmt})`,
    `Files scanned: ${scan.files.length}`,
    `Matched ROMs: ${scan.matched.length} of ${scan.dat.romCount}`,
    `Missing ROMs: ${scan.missing.length}`,
    `Extra files not in DAT: ${scan.extraFiles.length}`,
  ].join("\n");
}
