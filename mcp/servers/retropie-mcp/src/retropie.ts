import { constants } from "node:fs";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export class RetropieError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RetropieError";
  }
}

export interface SystemDef {
  name: string;
  fullname?: string;
  path?: string;
  extensions: string[];
  command?: string;
  platform?: string;
  theme?: string;
}

export interface GameEntry {
  path: string;
  name?: string;
  desc?: string;
  rating?: string;
  releasedate?: string;
  developer?: string;
  publisher?: string;
  genre?: string;
  players?: string;
  image?: string;
  thumbnail?: string;
  marquee?: string;
  video?: string;
  favorite?: string;
  playcount?: string;
  lastplayed?: string;
  hidden?: string;
}

export type GamelistField = Exclude<keyof GameEntry, "path">;

export const DEFAULT_ES_SYSTEMS_PATH = "/etc/emulationstation/es_systems.cfg";
export const DEFAULT_CONFIG_DIR = "/opt/retropie/configs";

const CONTROL_RE = /[\u0000-\u001f]/;
const SYSTEM_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const SETTING_KEY_RE = /^[a-z0-9_]{1,80}$/;
const GAMELIST_FIELDS: GamelistField[] = [
  "name",
  "desc",
  "rating",
  "releasedate",
  "developer",
  "publisher",
  "genre",
  "players",
  "image",
  "thumbnail",
  "marquee",
  "video",
  "favorite",
  "playcount",
  "lastplayed",
  "hidden",
];

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function cleanPath(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 4096) {
    throw new RetropieError(`${label} must be 1 to 4096 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new RetropieError(`${label} must not contain control characters.`);
  return cleaned;
}

async function requireFile(value: string, label: string): Promise<string> {
  const path = cleanPath(value, label);
  let info;
  try {
    info = await stat(path);
  } catch {
    throw new RetropieError(`${label} not found: ${path}`);
  }
  if (!info.isFile()) throw new RetropieError(`${label} is not a file: ${path}`);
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

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function tagText(block: string, tag: string): string | undefined {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = re.exec(block);
  if (match === null) return undefined;
  const value = decodeEntities(match[1].replace(/<[^>]*>/g, "")).trim();
  return value === "" ? undefined : value;
}

function parseSystems(content: string, path: string): SystemDef[] {
  const systems: SystemDef[] = [];
  const re = /<system\b[^>]*>([\s\S]*?)<\/system>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(content)) !== null) {
    const body = match[1];
    const name = tagText(body, "name");
    if (name === undefined) continue;
    const system: SystemDef = { name, extensions: [] };
    const fullname = tagText(body, "fullname");
    if (fullname !== undefined) system.fullname = fullname;
    const romPath = tagText(body, "path");
    if (romPath !== undefined) system.path = romPath;
    const extensions = tagText(body, "extension");
    if (extensions !== undefined) system.extensions = extensions.split(/\s+/).filter((item) => item.length > 0);
    const command = tagText(body, "command");
    if (command !== undefined) system.command = command;
    const platform = tagText(body, "platform");
    if (platform !== undefined) system.platform = platform;
    const theme = tagText(body, "theme");
    if (theme !== undefined) system.theme = theme;
    systems.push(system);
  }
  if (systems.length === 0) {
    throw new RetropieError(`es_systems.cfg is not valid XML: no <system> entries found (${path}).`);
  }
  return systems;
}

function parseGamelist(content: string, path: string): GameEntry[] {
  if (!/<gameList\b/i.test(content) && !/<game\b/i.test(content)) {
    throw new RetropieError(`gamelist.xml is not valid XML: missing <gameList> (${path}).`);
  }
  const games: GameEntry[] = [];
  const re = /<game\b[^>]*>([\s\S]*?)<\/game>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(content)) !== null) {
    const body = match[1];
    const gamePath = tagText(body, "path");
    if (gamePath === undefined) continue;
    const game: GameEntry = { path: gamePath };
    for (const field of GAMELIST_FIELDS) {
      const value = tagText(body, field);
      if (value !== undefined) (game as unknown as Record<string, string>)[field] = value;
    }
    games.push(game);
  }
  return games;
}

async function readTextFile(path: string, label: string): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    throw new RetropieError(`Could not read ${label} "${path}": ${messageOf(error)}`);
  }
}

async function uniqueBackupPath(sourcePath: string, backupDir?: string): Promise<string> {
  const stamp = Date.now();
  for (let attempt = 0; attempt < 100; attempt++) {
    const suffix = attempt === 0 ? "" : `.${attempt}`;
    const candidate =
      backupDir === undefined
        ? `${sourcePath}.bak.${stamp}${suffix}`
        : join(backupDir, `${sourcePath.split(/[\\/]/).pop() ?? "file"}.bak.${stamp}${suffix}`);
    try {
      await stat(candidate);
    } catch {
      return candidate;
    }
  }
  throw new RetropieError(`Could not choose a backup file name for "${sourcePath}".`);
}

async function backupFile(sourcePath: string, backupDir?: string): Promise<string> {
  const destination = await uniqueBackupPath(sourcePath, backupDir);
  if (backupDir !== undefined) await mkdir(backupDir, { recursive: true });
  try {
    await copyFile(sourcePath, destination, constants.COPYFILE_EXCL);
  } catch (error) {
    throw new RetropieError(`Could not back up "${sourcePath}": ${messageOf(error)}`);
  }
  return destination;
}

export async function listSystems(esSystemsPath = DEFAULT_ES_SYSTEMS_PATH): Promise<string> {
  const path = await requireFile(esSystemsPath, "esSystemsPath");
  const content = await readTextFile(path, "es_systems.cfg");
  const systems = parseSystems(content, path);
  const lines: string[] = [`Systems: ${systems.length}`, `File: ${path}`];
  systems.forEach((system, index) => {
    lines.push(`${index + 1}. ${system.name}${system.fullname !== undefined ? ` — ${system.fullname}` : ""}`);
    if (system.path !== undefined) lines.push(`   ROM path: ${system.path}`);
    if (system.extensions.length > 0) lines.push(`   Extensions: ${system.extensions.join(" ")}`);
    if (system.command !== undefined) lines.push(`   Command: ${system.command}`);
    if (system.platform !== undefined) lines.push(`   Platform: ${system.platform}`);
    if (system.theme !== undefined) lines.push(`   Theme: ${system.theme}`);
  });
  return lines.join("\n");
}

function formatGameLine(game: GameEntry): string {
  const parts: string[] = [game.name ?? game.path, game.path];
  if (game.genre !== undefined) parts.push(`genre ${game.genre}`);
  if (game.developer !== undefined) parts.push(`developer ${game.developer}`);
  if (game.publisher !== undefined) parts.push(`publisher ${game.publisher}`);
  if (game.rating !== undefined) parts.push(`rating ${game.rating}`);
  if (game.releasedate !== undefined) parts.push(`released ${game.releasedate}`);
  if (game.players !== undefined) parts.push(`players ${game.players}`);
  if (game.favorite !== undefined) parts.push(`favorite ${game.favorite}`);
  if (game.playcount !== undefined) parts.push(`playcount ${game.playcount}`);
  if (game.lastplayed !== undefined) parts.push(`lastplayed ${game.lastplayed}`);
  if (game.hidden !== undefined) parts.push(`hidden ${game.hidden}`);
  if (game.desc !== undefined) parts.push(`desc ${game.desc.replace(/\s+/g, " ")}`);
  return parts.join(" | ");
}

export async function readGamelist(gamelistPath: string, limit = 100, offset = 0): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new RetropieError("limit must be an integer from 1 to 500.");
  }
  if (!Number.isInteger(offset) || offset < 0) throw new RetropieError("offset must be a non-negative integer.");
  const path = await requireFile(gamelistPath, "gamelistPath");
  const content = await readTextFile(path, "gamelist.xml");
  const games = parseGamelist(content, path);
  const shown = games.slice(offset, offset + limit);
  const remaining = Math.max(0, games.length - offset - shown.length);
  const lines: string[] = [`Gamelist: ${path}`, `Games: ${games.length} total (showing ${shown.length}, limit ${limit}, offset ${offset})`];
  if (shown.length === 0) {
    lines.push(games.length === 0 ? "No games in this gamelist." : "No games at this offset.");
    return lines.join("\n");
  }
  shown.forEach((game, index) => lines.push(`${index + 1}. ${formatGameLine(game)}`));
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return lines.join("\n");
}

export async function searchGamelist(
  gamelistPath: string,
  query: string,
  limit = 25,
  offset = 0,
): Promise<string> {
  const needleText = query.trim();
  if (needleText.length === 0 || needleText.length > 100) {
    throw new RetropieError("query must be 1 to 100 characters.");
  }
  if (CONTROL_RE.test(needleText)) throw new RetropieError("query must not contain control characters.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new RetropieError("limit must be an integer from 1 to 500.");
  }
  if (!Number.isInteger(offset) || offset < 0) throw new RetropieError("offset must be a non-negative integer.");
  const path = await requireFile(gamelistPath, "gamelistPath");
  const content = await readTextFile(path, "gamelist.xml");
  const games = parseGamelist(content, path);
  const needle = needleText.toLowerCase();
  const matched = games.filter(
    (game) => game.path.toLowerCase().includes(needle) || (game.name ?? "").toLowerCase().includes(needle),
  );
  const shown = matched.slice(offset, offset + limit);
  const remaining = Math.max(0, matched.length - offset - shown.length);
  const lines: string[] = [
    `Matches: ${matched.length} total (showing ${shown.length}, limit ${limit}, offset ${offset}, query "${needleText}")`,
  ];
  if (shown.length === 0) {
    lines.push("No games matched.");
    return lines.join("\n");
  }
  shown.forEach((game, index) => lines.push(`${index + 1}. ${formatGameLine(game)}`));
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return lines.join("\n");
}

function cleanFieldValue(key: GamelistField, raw: unknown): string {
  if (typeof raw !== "string") throw new RetropieError(`${key} must be a string.`);
  const value = raw.trim();
  const maxLength = key === "desc" ? 2000 : 500;
  if (value.length > maxLength) throw new RetropieError(`${key} must be ${maxLength} characters or fewer.`);
  if (CONTROL_RE.test(value)) throw new RetropieError(`${key} must not contain control characters.`);
  if (key === "favorite" || key === "hidden") {
    if (value !== "true" && value !== "false") throw new RetropieError(`${key} must be "true" or "false".`);
  }
  if (key === "rating") {
    const parsed = Number(value);
    if (value === "" || !Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
      throw new RetropieError("rating must be a number from 0 to 1.");
    }
  }
  if (key === "playcount" && !/^\d+$/.test(value)) {
    throw new RetropieError("playcount must be a non-negative integer.");
  }
  return value;
}

export async function updateGamelist(
  gamelistPath: string,
  gamePath: string,
  fields: Record<string, unknown>,
): Promise<string> {
  const path = await requireFile(gamelistPath, "gamelistPath");
  const target = gamePath.trim();
  if (target.length === 0 || target.length > 4096) throw new RetropieError("gamePath must be 1 to 4096 characters.");
  if (CONTROL_RE.test(target)) throw new RetropieError("gamePath must not contain control characters.");
  const entries = Object.entries(fields ?? {});
  if (entries.length === 0) throw new RetropieError("Provide at least one field to update.");
  const updates = new Map<GamelistField, string>();
  for (const [key, value] of entries) {
    if (!GAMELIST_FIELDS.includes(key as GamelistField)) {
      throw new RetropieError(`Unknown field "${key}". Allowed fields: path, ${GAMELIST_FIELDS.join(", ")}.`);
    }
    const field = key as GamelistField;
    if (value === undefined) continue;
    updates.set(field, cleanFieldValue(field, value));
  }
  if (updates.size === 0) throw new RetropieError("Provide at least one field to update.");
  const content = await readTextFile(path, "gamelist.xml");
  parseGamelist(content, path);
  const re = /<game\b[^>]*>([\s\S]*?)<\/game>/gi;
  let match: RegExpExecArray | null;
  let updatedContent: string | undefined;
  let matchedName: string | undefined;
  while ((match = re.exec(content)) !== null) {
    const body = match[1];
    const entryPath = tagText(body, "path");
    if (entryPath !== target) continue;
    let newBody = body;
    for (const [field, value] of updates) {
      const escaped = escapeXml(value);
      const tagRe = new RegExp(`(<${field}\\b[^>]*>)([\\s\\S]*?)(<\\/${field}>)`, "i");
      if (tagRe.test(newBody)) {
        newBody = newBody.replace(tagRe, (_all, open: string, _old: string, close: string) => `${open}${escaped}${close}`);
      } else {
        const closingIndex = newBody.search(/<\/game>\s*$/i);
        if (closingIndex >= 0) {
          newBody = `${newBody.slice(0, closingIndex).replace(/\s*$/, "")}\n  <${field}>${escaped}</${field}>\n${newBody.slice(closingIndex)}`;
        } else {
          newBody = `${newBody}\n  <${field}>${escaped}</${field}>\n`;
        }
      }
    }
    const openTag = match[0].slice(0, match[0].indexOf(">") + 1);
    const newBlock = `${openTag}${newBody}</game>`;
    updatedContent = content.slice(0, match.index) + newBlock + content.slice(match.index + match[0].length);
    matchedName = tagText(newBody, "name") ?? target;
    break;
  }
  if (updatedContent === undefined) throw new RetropieError(`Game not found in gamelist: "${target}".`);
  parseGamelist(updatedContent, path);
  const backup = await backupFile(path);
  try {
    await writeFile(path, updatedContent, "utf8");
  } catch (error) {
    throw new RetropieError(`Could not write gamelist "${path}": ${messageOf(error)}`);
  }
  return [
    `Updated gamelist: ${path}`,
    `Game: ${matchedName ?? target}`,
    `Set fields: ${[...updates.keys()].join(", ")}`,
    `Backup: ${backup}`,
  ].join("\n");
}

function normalizeSystem(value: string): string {
  const cleaned = value.trim();
  if (!SYSTEM_RE.test(cleaned)) {
    throw new RetropieError("system must be 1 to 64 letters, numbers, dots, dashes, or underscores.");
  }
  return cleaned;
}

function parseRetroArchConfig(content: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (key !== "") settings.set(key, value);
  }
  return settings;
}

export async function getEmulatorConfig(
  system: string,
  configDir = DEFAULT_CONFIG_DIR,
  esSystemsPath?: string,
): Promise<string> {
  const name = normalizeSystem(system);
  const configRoot = cleanPath(configDir, "configDir");
  const overridePath = join(configRoot, name, "retroarch.cfg");
  const basePath = join(configRoot, "all", "retroarch.cfg");
  let overrideContent: string;
  try {
    overrideContent = await readFile(overridePath, "utf8");
  } catch {
    throw new RetropieError(`No RetroArch config file for system "${name}": ${overridePath}`);
  }
  let baseSettings: Map<string, string> | undefined;
  let baseContent: string | undefined;
  try {
    baseContent = await readFile(basePath, "utf8");
  } catch {
    baseContent = undefined;
  }
  if (baseContent !== undefined) baseSettings = parseRetroArchConfig(baseContent);
  const overrideSettings = parseRetroArchConfig(overrideContent);
  const lines: string[] = [`System: ${name}`, `Override file: ${overridePath}`];
  lines.push(`Base file: ${baseContent !== undefined ? basePath : "(none)"}`);
  if (esSystemsPath !== undefined) {
    const systemsPath = await requireFile(esSystemsPath, "esSystemsPath");
    const systems = parseSystems(await readTextFile(systemsPath, "es_systems.cfg"), systemsPath);
    const found = systems.find((item) => item.name === name);
    if (found === undefined) throw new RetropieError(`System "${name}" not found in es_systems.cfg.`);
    if (found.command !== undefined) lines.push(`Command: ${found.command}`);
    if (found.path !== undefined) lines.push(`ROM path: ${found.path}`);
  }
  const keys = [...overrideSettings.keys()].sort((a, b) => a.localeCompare(b));
  lines.push(`Settings (${keys.length}):`);
  for (const key of keys) {
    const value = overrideSettings.get(key) ?? "";
    const overrides = baseSettings !== undefined && baseSettings.has(key) && baseSettings.get(key) !== value;
    lines.push(`${key} = ${value}${overrides ? " (overrides base)" : ""}`);
  }
  return lines.join("\n");
}

function cleanSettingValue(key: string, value: unknown): string {
  if (typeof value !== "string") throw new RetropieError(`Setting "${key}" must be a string.`);
  const cleaned = value.trim();
  if (cleaned.length > 500 || /[\u0000-\u001f\u007f]/.test(cleaned)) {
    throw new RetropieError(`Setting "${key}" must be one line of 500 characters or fewer.`);
  }
  return cleaned;
}

export async function updateEmulatorConfig(
  system: string,
  settings: Record<string, unknown>,
  configDir = DEFAULT_CONFIG_DIR,
): Promise<string> {
  const name = normalizeSystem(system);
  const configRoot = cleanPath(configDir, "configDir");
  const entries = Object.entries(settings ?? {});
  if (entries.length === 0) throw new RetropieError("settings must contain at least one key.");
  const cleanSettings = new Map<string, string>();
  for (const [key, value] of entries) {
    if (!SETTING_KEY_RE.test(key)) {
      throw new RetropieError(`Setting name "${key}" must use lower-case letters, numbers, or underscores (1 to 80 characters).`);
    }
    cleanSettings.set(key, cleanSettingValue(key, value));
  }
  const overridePath = join(configRoot, name, "retroarch.cfg");
  let existing: string | undefined;
  try {
    existing = await readFile(overridePath, "utf8");
  } catch {
    existing = undefined;
  }
  const lines = existing === undefined ? [] : existing.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  for (const [key, value] of cleanSettings) {
    const lineRe = new RegExp(`^\\s*${key}\\s*=`);
    const index = lines.findIndex((line) => lineRe.test(line));
    const quoted = `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    if (index >= 0) lines[index] = `${key} = ${quoted}`;
    else lines.push(`${key} = ${quoted}`);
  }
  let backup: string | undefined;
  if (existing !== undefined) backup = await backupFile(overridePath);
  await mkdir(dirname(overridePath), { recursive: true });
  try {
    await writeFile(overridePath, `${lines.join("\n")}\n`, "utf8");
  } catch (error) {
    throw new RetropieError(`Could not write config "${overridePath}": ${messageOf(error)}`);
  }
  return [
    `Updated: ${overridePath}`,
    `Settings set: ${[...cleanSettings.keys()].join(", ")}`,
    `Backup: ${backup ?? "(no previous file)"}`,
  ].join("\n");
}

export async function backupConfig(path: string, backupDir?: string): Promise<string> {
  const source = await requireFile(path, "path");
  const dir = backupDir === undefined ? undefined : cleanPath(backupDir, "backupDir");
  const destination = await backupFile(source, dir);
  const info = await stat(destination);
  return [
    `Backup written: ${destination}`,
    `From: ${source}`,
    `Size: ${info.size} bytes`,
  ].join("\n");
}
