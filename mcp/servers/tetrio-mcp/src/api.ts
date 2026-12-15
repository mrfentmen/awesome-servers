export class TetrioError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "TetrioError";
    this.status = status;
  }
}

export interface TetrioClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  minIntervalMs?: number;
  defaultCacheTtlMs?: number;
  baseUrl?: string;
}

export type SummaryMode = "40l" | "blitz" | "zenith" | "zenithex" | "league" | "zen" | "achievements";
export type RecordMode = "40l" | "blitz" | "zenith" | "zenithex" | "league";
export type UserRecordBoard = "top" | "recent" | "progression";
export type LeaderboardBoard = "league" | "xp" | "ar";
export type SearchConnection = "discord" | "twitch" | "twitter" | "reddit" | "youtube" | "steam";
export type SearchKind = "id" | "username" | "display_username";

export interface UserSummariesOptions {
  gamemode?: SummaryMode;
}

export interface SearchUsersOptions {
  connection: SearchConnection;
  kind: SearchKind;
  value: string;
}

export interface LeaderboardOptions {
  board: LeaderboardBoard;
  limit?: number;
  country?: string;
  after?: string;
  before?: string;
}

export interface UserRecordsOptions {
  gamemode: RecordMode;
  leaderboard?: UserRecordBoard;
  limit?: number;
  after?: string;
  before?: string;
}

export interface RecordsOptions {
  leaderboard: string;
  limit?: number;
  after?: string;
  before?: string;
}

export interface NewsOptions {
  stream?: string;
  limit?: number;
}

export interface AchievementsOptions {
  limit?: number;
  offset?: number;
}

const API_BASE = "https://ch.tetr.io/api";
const USER_AGENT = "tetrio-mcp/1.0.0 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MIN_INTERVAL_MS = 1_000;
const DEFAULT_CACHE_TTL_MS = 60_000;
const RETRY_DELAY_MS = 1_000;

type Obj = Record<string, unknown>;
type QueryValue = string | number | boolean | undefined;

const SUMMARY_MODES: SummaryMode[] = ["40l", "blitz", "zenith", "zenithex", "league", "zen", "achievements"];
const RECORD_MODES: RecordMode[] = ["40l", "blitz", "zenith", "zenithex", "league"];
const USER_RECORD_BOARDS: UserRecordBoard[] = ["top", "recent", "progression"];
const LEADERBOARD_BOARDS: LeaderboardBoard[] = ["league", "xp", "ar"];
const CONNECTIONS: SearchConnection[] = ["discord", "twitch", "twitter", "reddit", "youtube", "steam"];
const SEARCH_KINDS: SearchKind[] = ["id", "username", "display_username"];

function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obj(value: unknown): Obj {
  return isObj(value) ? value : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function toNum(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function text(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function buildQuery(query: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    params.set(key, String(value));
  }
  return params.toString();
}

function parseErrorMessage(payload: unknown): string | undefined {
  const body = obj(payload);
  return text(obj(body.error).msg) ?? text(body.message);
}

function friendlyHttpError(status: number, message: string | undefined): string {
  const detail = message?.replace(/\.+$/, "");
  if (status === 404) return `TETR.IO resource not found (HTTP 404): ${detail ?? "Not found"}.`;
  if (status === 422) return `TETR.IO rejected the request (HTTP 422): ${detail ?? "Bad request"}.`;
  if (status === 429) {
    return "TETR.IO rate limit reached (HTTP 429). Wait and retry; keep requests to about one per second.";
  }
  if (status >= 500) return `TETR.IO server error (HTTP ${status}). Try again later.`;
  return `TETR.IO returned HTTP ${status}${detail ? `: ${detail}` : ""}.`;
}

export class TetrioClient {
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly timeoutMs: number;
  private readonly minIntervalMs: number;
  private readonly defaultCacheTtlMs: number;
  private readonly baseUrl: string;
  private readonly cache = new Map<string, { expiresAt: number; data: unknown }>();
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private gate: Promise<void> = Promise.resolve();

  constructor(options: TetrioClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
    this.defaultCacheTtlMs = options.defaultCacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.baseUrl = (options.baseUrl ?? API_BASE).replace(/\/+$/, "");
  }

  request(path: string, query: Record<string, QueryValue> = {}): Promise<unknown> {
    const qs = buildQuery(query);
    const key = `${path}${qs ? `?${qs}` : ""}`;
    const cached = this.cache.get(key);
    if (cached !== undefined && this.now() < cached.expiresAt) return Promise.resolve(cached.data);
    const run = this.gate.then(() => this.fetchWithRetry(path, qs, key));
    this.gate = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async fetchWithRetry(path: string, qs: string, key: string): Promise<unknown> {
    const cached = this.cache.get(key);
    if (cached !== undefined && this.now() < cached.expiresAt) return cached.data;
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await this.sleep(RETRY_DELAY_MS);
      await this.pace();
      try {
        const response = await this.fetchOnce(`${this.baseUrl}${path}${qs ? `?${qs}` : ""}`);
        let payload: unknown;
        try {
          payload = JSON.parse(response.text);
        } catch {
          payload = undefined;
        }
        if (response.status < 200 || response.status >= 300) {
          throw new TetrioError(
            friendlyHttpError(response.status, parseErrorMessage(payload)),
            response.status,
          );
        }
        if (payload === undefined) {
          throw new TetrioError("TETR.IO returned a response that was not valid JSON.");
        }
        if (obj(payload).success !== true) {
          throw new TetrioError(parseErrorMessage(payload) ?? "TETR.IO rejected the request.");
        }
        const data = obj(payload).data;
        const cachedUntil = toNum(obj(obj(payload).cache).cached_until);
        const now = this.now();
        const expiresAt = cachedUntil !== undefined && cachedUntil > now ? cachedUntil : now + this.defaultCacheTtlMs;
        this.cache.set(key, { expiresAt, data });
        return data;
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof TetrioError &&
          error.status !== undefined &&
          (error.status === 429 || error.status >= 500);
        if (!retryable) throw error;
      }
    }
    throw lastError;
  }

  private async pace(): Promise<void> {
    const waitMs = this.minIntervalMs - (this.now() - this.lastRequestAt);
    if (waitMs > 0) await this.sleep(waitMs);
    this.lastRequestAt = this.now();
  }

  private async fetchOnce(url: string): Promise<{ status: number; text: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(url, {
        method: "GET",
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: controller.signal,
      });
      const body = await response.text();
      return { status: response.status, text: body };
    } catch (error) {
      if (controller.signal.aborted) {
        const seconds = this.timeoutMs >= 1000 ? `${Math.round(this.timeoutMs / 1000)}s` : `${this.timeoutMs}ms`;
        throw new TetrioError(`TETR.IO request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new TetrioError(`Could not reach TETR.IO: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

function formatNumber(value: unknown): string | undefined {
  const number = toNum(value);
  if (number === undefined) return undefined;
  return number.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function formatFixed(value: unknown, digits = 2): string | undefined {
  const number = toNum(value);
  if (number === undefined) return undefined;
  return number.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function formatDuration(seconds: unknown): string | undefined {
  const total = toNum(seconds);
  if (total === undefined) return undefined;
  if (total >= 86400) return `${(total / 86400).toFixed(1)} days`;
  if (total >= 3600) return `${(total / 3600).toFixed(1)} hours`;
  if (total >= 60) return `${(total / 60).toFixed(1)} minutes`;
  return `${Math.round(total)} seconds`;
}

function formatGameTime(ms: unknown): string | undefined {
  const value = toNum(ms);
  if (value === undefined) return undefined;
  return `${(value / 1000).toFixed(2)}s`;
}

function formatPrisecter(value: unknown): string | undefined {
  const p = obj(value);
  const pri = toNum(p.pri);
  const sec = toNum(p.sec);
  const ter = toNum(p.ter);
  if (pri === undefined && sec === undefined && ter === undefined) return undefined;
  return `${pri ?? 0}:${sec ?? 0}:${ter ?? 0}`;
}

function normalizeUser(value: string): string {
  const user = value.trim().toLowerCase();
  if (!/^[a-z0-9_.-]{1,64}$/.test(user)) {
    throw new TetrioError('user must be a TETR.IO username or user ID (letters, numbers, "_", ".", "-").');
  }
  return user;
}

function normalizeEnum<T extends string>(value: string, allowed: T[], label: string): T {
  const cleaned = value.trim().toLowerCase();
  const found = allowed.find((item) => item === cleaned);
  if (found === undefined) {
    throw new TetrioError(`${label} must be one of: ${allowed.join(", ")}.`);
  }
  return found;
}

function normalizeLimit(value: number | undefined, fallback: number, maximum: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new TetrioError(`limit must be an integer from 1 to ${maximum}.`);
  }
  return value;
}

function normalizeOffset(value: number | undefined): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0) {
    throw new TetrioError("offset must be a non-negative integer.");
  }
  return value;
}

function normalizePrisecter(value: string, name: string): string {
  const cleaned = value.trim();
  const parts = cleaned.split(":");
  const valid =
    parts.length === 3 &&
    parts.every((part) => part.trim() !== "" && Number.isFinite(Number(part)));
  if (!valid) {
    throw new TetrioError(`${name} must contain three numbers separated by colons, for example "1000:0:0".`);
  }
  return cleaned;
}

function normalizeCursor(after: string | undefined, before: string | undefined): { after?: string; before?: string } {
  const result: { after?: string; before?: string } = {};
  if (after !== undefined) result.after = normalizePrisecter(after, "after");
  if (before !== undefined) result.before = normalizePrisecter(before, "before");
  if (result.after !== undefined && result.before !== undefined) {
    throw new TetrioError("after and before cannot be used together.");
  }
  return result;
}

function cursorSuffix(cursor: { after?: string; before?: string }): string {
  if (cursor.after !== undefined) return ` | after ${cursor.after}`;
  if (cursor.before !== undefined) return ` | before ${cursor.before}`;
  return "";
}

function nextCursorLine(entries: unknown[]): string | undefined {
  if (entries.length === 0) return undefined;
  const last = obj(entries[entries.length - 1]);
  const cursor = formatPrisecter(last.p);
  return cursor === undefined ? undefined : `Next after: ${cursor}`;
}

function formatLeagueResults(results: Obj): string {
  const board = list(results.leaderboard);
  const players: string[] = [];
  for (const raw of board.slice(0, 6)) {
    const player = obj(raw);
    const name = text(player.username) ?? "unknown";
    const bits: string[] = [];
    const wins = toNum(player.wins);
    if (wins !== undefined) bits.push(`${wins} wins`);
    const stats = obj(player.stats);
    const apm = formatFixed(stats.apm, 1);
    if (apm !== undefined) bits.push(`apm ${apm}`);
    const pps = formatFixed(stats.pps, 2);
    if (pps !== undefined) bits.push(`pps ${pps}`);
    const vs = formatFixed(stats.vsscore, 1);
    if (vs !== undefined) bits.push(`vs ${vs}`);
    players.push(`${name} (${bits.join(", ")})`);
  }
  if (board.length > 6) players.push(`+${board.length - 6} more`);
  return players.length > 0 ? `match: ${players.join("; ")}` : "league match";
}

function formatRecordSummary(record: unknown): string {
  const entry = obj(record);
  if (Object.keys(entry).length === 0) return "no record";
  const mode = text(entry.gamemode) ?? "record";
  const results = obj(entry.results);
  if (mode === "league" || results.leaderboard !== undefined) return formatLeagueResults(results);
  const stats = obj(results.stats);
  const aggregate = obj(results.aggregatestats);
  const bits: string[] = [];
  const finaltime = formatGameTime(stats.finaltime);
  if (finaltime !== undefined) bits.push(`time ${finaltime}`);
  const score = formatNumber(stats.score);
  if (score !== undefined) bits.push(`score ${score}`);
  const lines = toNum(stats.lines);
  if (lines !== undefined) bits.push(`lines ${lines}`);
  const level = toNum(stats.level);
  if (level !== undefined && mode !== "40l") bits.push(`level ${level}`);
  const pps = formatFixed(aggregate.pps, 2);
  if (pps !== undefined) bits.push(`pps ${pps}`);
  const apm = formatFixed(aggregate.apm, 2);
  if (apm !== undefined && (toNum(aggregate.apm) ?? 0) > 0) bits.push(`apm ${apm}`);
  const date = text(entry.ts);
  if (date !== undefined) bits.push(`date ${date}`);
  const replay = text(entry.replayid);
  if (replay !== undefined) bits.push(`replay ${replay}`);
  return bits.length > 0 ? bits.join(" | ") : "no stats";
}

function formatRecordLine(entry: unknown, index: number, showUser: boolean): string {
  const record = obj(entry);
  const user = obj(record.user);
  const mode = text(record.gamemode) ?? "record";
  const results = obj(record.results);
  const parts: string[] = [];
  const username = text(user.username);
  if (showUser && username !== undefined) {
    const country = text(user.country);
    const supporter = user.supporter === true ? " ★" : "";
    parts.push(`${username}${country !== undefined ? ` (${country})` : ""}${supporter}`);
  }
  parts.push(mode);
  if (record.pb === true) parts.push("PB");
  if (mode === "league" || results.leaderboard !== undefined) {
    parts.push(formatLeagueResults(results));
  } else {
    const stats = obj(results.stats);
    const aggregate = obj(results.aggregatestats);
    const time = formatGameTime(stats.finaltime);
    if (time !== undefined) parts.push(`time ${time}`);
    const score = formatNumber(stats.score);
    if (score !== undefined) parts.push(`score ${score}`);
    const lines = toNum(stats.lines);
    if (lines !== undefined) parts.push(`lines ${lines}`);
    const pps = formatFixed(aggregate.pps, 2);
    if (pps !== undefined) parts.push(`pps ${pps}`);
    const apm = formatFixed(aggregate.apm, 2);
    if (apm !== undefined && (toNum(aggregate.apm) ?? 0) > 0) parts.push(`apm ${apm}`);
    const vs = formatFixed(aggregate.vsscore, 1);
    if (vs !== undefined && (toNum(aggregate.vsscore) ?? 0) > 0) parts.push(`vs ${vs}`);
  }
  const ts = text(record.ts);
  if (ts !== undefined) parts.push(ts);
  const replay = text(record.replayid);
  if (replay !== undefined) parts.push(`replay ${replay}`);
  return `${index}. ${parts.join(" | ")}`;
}

function rankSuffix(summary: Obj): string {
  const rank = toNum(summary.rank);
  const local = toNum(summary.rank_local);
  const bits: string[] = [];
  if (rank !== undefined && rank >= 0) bits.push(`global #${rank}`);
  if (local !== undefined && local >= 0) bits.push(`country #${local}`);
  return bits.length > 0 ? ` [${bits.join(", ")}]` : "";
}

function formatGxe(value: unknown): string | undefined {
  const number = toNum(value);
  if (number === undefined) return undefined;
  return `${number.toFixed(3).replace(/\.?0+$/, "")}%`;
}

function formatLeagueInline(league: Obj): string {
  const bits: string[] = [];
  const rank = text(league.rank);
  if (rank !== undefined) bits.push(`rank ${rank}`);
  const tr = formatNumber(league.tr);
  if (tr !== undefined) bits.push(`TR ${tr}`);
  const glicko = formatFixed(league.glicko, 2);
  if (glicko !== undefined) bits.push(`Glicko ${glicko}`);
  const played = toNum(league.gamesplayed);
  const won = toNum(league.gameswon);
  if (played !== undefined && won !== undefined) bits.push(`games ${won}/${played}`);
  return bits.length > 0 ? bits.join(" | ") : "no league data";
}

function formatLeagueBody(league: Obj): string[] {
  const lines: string[] = [];
  const rank = text(league.rank);
  const best = text(league.bestrank);
  if (rank !== undefined) {
    lines.push(`Rank: ${rank}${best !== undefined && best !== rank ? ` (best ${best})` : ""}`);
  }
  const tr = formatNumber(league.tr);
  const glicko = formatFixed(league.glicko, 2);
  const rd = formatFixed(league.rd, 2);
  const gxe = formatGxe(league.gxe);
  const ratingBits: string[] = [];
  if (tr !== undefined) ratingBits.push(`TR ${tr}`);
  if (glicko !== undefined) ratingBits.push(`Glicko ${glicko}${rd !== undefined ? ` (RD ${rd})` : ""}`);
  if (gxe !== undefined) ratingBits.push(`GXE ${gxe}`);
  if (ratingBits.length > 0) lines.push(ratingBits.join(" | "));
  const played = toNum(league.gamesplayed);
  const won = toNum(league.gameswon);
  if (played !== undefined && won !== undefined) {
    const rate = played > 0 ? ` (${((won / played) * 100).toFixed(1)}% wins)` : "";
    lines.push(`Games: ${played} played, ${won} won${rate}`);
  }
  const apm = formatFixed(league.apm, 1);
  const pps = formatFixed(league.pps, 2);
  const vs = formatFixed(league.vs, 1);
  const statBits: string[] = [];
  if (apm !== undefined) statBits.push(`APM ${apm}`);
  if (pps !== undefined) statBits.push(`PPS ${pps}`);
  if (vs !== undefined) statBits.push(`VS ${vs}`);
  if (statBits.length > 0) lines.push(statBits.join(" | "));
  const standing = toNum(league.standing);
  const local = toNum(league.standing_local);
  const percentile = toNum(league.percentile);
  const placeBits: string[] = [];
  if (standing !== undefined) placeBits.push(`standing ${standing}${local !== undefined ? ` (country ${local})` : ""}`);
  if (percentile !== undefined) placeBits.push(`percentile ${(percentile * 100).toFixed(2)}%`);
  if (typeof league.decaying === "boolean") placeBits.push(`decaying ${league.decaying ? "yes" : "no"}`);
  if (placeBits.length > 0) lines.push(placeBits.join(" | "));
  return lines;
}

function formatAchievementsData(user: string, raw: unknown, limit: number, offset: number): string {
  const items = list(raw);
  const page = items.slice(offset, offset + limit);
  const header = `Achievements for ${user}: ${items.length} total (showing ${page.length} from offset ${offset})`;
  if (items.length === 0) return `${header}\nNo achievements found.`;
  const lines = [header];
  page.forEach((item, index) => {
    const achievement = obj(item);
    const name = text(achievement.name) ?? "Unknown";
    const category = text(achievement.category) ?? "uncategorized";
    const bits: string[] = [];
    const object = text(achievement.object);
    if (object !== undefined) bits.push(object);
    const value = toNum(achievement.v);
    if (value !== undefined) bits.push(`value ${formatNumber(value)}`);
    else bits.push("not achieved");
    const rank = toNum(achievement.rank);
    if (rank !== undefined) bits.push(`rank ${rank}`);
    const pos = toNum(achievement.pos);
    const total = toNum(achievement.total);
    if (pos !== undefined && total !== undefined) bits.push(`#${pos} of ${total}`);
    const progress = toNum(achievement.progress);
    if (progress !== undefined && progress !== -1) bits.push(`progress ${formatNumber(progress)}`);
    const updated = text(achievement.t);
    if (updated !== undefined) bits.push(`updated ${updated}`);
    lines.push(`${offset + index + 1}. ${name} (${category}) — ${bits.join(" | ")}`);
    const desc = text(achievement.desc);
    if (desc !== undefined) lines.push(`   ${desc}`);
  });
  return lines.join("\n");
}

export async function getUser(client: TetrioClient, username: string): Promise<string> {
  const user = normalizeUser(username);
  const data = obj(await client.request(`/users/${encodeURIComponent(user)}`));
  if (Object.keys(data).length === 0) throw new TetrioError(`No user data returned for ${user}.`);
  const name = text(data.username) ?? user;
  const lines = [`User: ${name}`, `ID: ${text(data._id) ?? "unknown"}`];
  const meta: string[] = [];
  const role = text(data.role);
  if (role !== undefined) meta.push(`role ${role}`);
  const country = text(data.country);
  meta.push(`country ${country ?? "not shown"}`);
  if (data.supporter === true) meta.push("supporter");
  if (meta.length > 0) lines.push(meta.join(" | "));
  const xp = formatNumber(data.xp);
  if (xp !== undefined) lines.push(`XP: ${xp}`);
  const created = text(data.ts);
  if (created !== undefined) lines.push(`Created: ${created}`);
  const played = toNum(data.gamesplayed);
  const won = toNum(data.gameswon);
  if (played !== undefined && won !== undefined) {
    if (played < 0 || won < 0) {
      lines.push("Games: hidden");
    } else {
      const rate = played > 0 ? ` (${((won / played) * 100).toFixed(1)}% wins)` : "";
      lines.push(`Games: ${played} played, ${won} won${rate}`);
    }
  }
  const gametime = formatDuration(data.gametime);
  if (gametime !== undefined) lines.push(`Play time: ${gametime}`);
  const ar = formatNumber(data.ar);
  if (ar !== undefined) lines.push(`Achievement rating: ${ar}`);
  const bio = text(data.bio);
  if (bio !== undefined) lines.push(`Bio: ${bio}`);
  const badges = list(data.badges)
    .map((raw) => text(obj(raw).label) ?? text(obj(raw).id))
    .filter((label): label is string => label !== undefined);
  if (badges.length > 0) {
    lines.push(`Badges (${badges.length}): ${badges.slice(0, 8).join("; ")}${badges.length > 8 ? ` (+${badges.length - 8} more)` : ""}`);
  }
  const connections = obj(data.connections);
  const connectionKeys = Object.keys(connections);
  if (connectionKeys.length > 0) {
    lines.push("Connections:");
    for (const platform of connectionKeys) {
      const info = obj(connections[platform]);
      const label = text(info.username) ?? text(info.display_username) ?? text(info.id) ?? "linked";
      lines.push(`  - ${platform}: ${label}`);
    }
  }
  const achievements = list(data.achievements);
  if (achievements.length > 0) lines.push(`Achievements tracked: ${achievements.length}`);
  const oldNames = list(data.oldusernames)
    .map((nameValue) => text(nameValue))
    .filter((nameValue): nameValue is string => nameValue !== undefined);
  if (oldNames.length > 0) lines.push(`Old usernames: ${oldNames.join(", ")}`);
  return lines.join("\n");
}

export async function getUserSummaries(
  client: TetrioClient,
  username: string,
  options: UserSummariesOptions = {},
): Promise<string> {
  const user = normalizeUser(username);
  const gamemode =
    options.gamemode === undefined
      ? undefined
      : normalizeEnum(options.gamemode, SUMMARY_MODES, "gamemode");
  if (gamemode === undefined) {
    const data = obj(await client.request(`/users/${encodeURIComponent(user)}/summaries`));
    const lines = [`Summaries for ${user}:`];
    for (const mode of ["40l", "blitz", "zenith", "zenithex"] as const) {
      const summary = obj(data[mode]);
      lines.push(`${mode}: ${formatRecordSummary(summary.record)}${rankSuffix(summary)}`);
    }
    lines.push(`league: ${formatLeagueInline(obj(data.league))}`);
    const zen = obj(data.zen);
    lines.push(`zen: level ${text(zen.level) ?? "?"}, score ${formatNumber(zen.score) ?? "?"}`);
    lines.push(`achievements: ${list(data.achievements).length} tracked (use get_achievements for details)`);
    return lines.join("\n");
  }
  const raw = await client.request(`/users/${encodeURIComponent(user)}/summaries/${gamemode}`);
  if (gamemode === "achievements") return formatAchievementsData(user, raw, 20, 0);
  if (gamemode === "zen") {
    const zen = obj(raw);
    return `Zen summary for ${user}: level ${text(zen.level) ?? "?"}, score ${formatNumber(zen.score) ?? "?"}`;
  }
  if (gamemode === "league") {
    const lines = [`League summary for ${user}:`, ...formatLeagueBody(obj(raw))];
    return lines.join("\n");
  }
  const summary = obj(raw);
  const lines = [
    `Summary for ${user}: ${gamemode}`,
    `Record: ${formatRecordSummary(summary.record)}${rankSuffix(summary)}`,
  ];
  const best = obj(summary.best);
  if (Object.keys(best).length > 0) {
    lines.push(`Best: ${formatRecordSummary(best.record)}${rankSuffix(best)}`);
  }
  return lines.join("\n");
}

export async function searchUsers(client: TetrioClient, options: SearchUsersOptions): Promise<string> {
  const connection = normalizeEnum(options.connection, CONNECTIONS, "connection");
  const kind = normalizeEnum(options.kind, SEARCH_KINDS, "kind");
  if (kind === "display_username" && connection !== "twitch" && connection !== "twitter") {
    throw new TetrioError("kind display_username is only available for twitch and twitter.");
  }
  const value = options.value.trim();
  if (value === "" || value.length > 100 || value.includes(":")) {
    throw new TetrioError('value must be 1 to 100 characters and must not contain ":".');
  }
  const query = encodeURIComponent(`${connection}:${kind}:${value}`);
  const data = obj(await client.request(`/users/search/${query}`));
  const users = list(data.users);
  const lines = [`Users found: ${users.length} (${connection}:${kind})`];
  if (users.length === 0) {
    lines.push("No users found for that social connection.");
  } else {
    users.forEach((raw, index) => {
      const user = obj(raw);
      const bits: string[] = [];
      const id = text(user._id);
      if (id !== undefined) bits.push(`id ${id}`);
      const role = text(user.role);
      if (role !== undefined) bits.push(`role ${role}`);
      const country = text(user.country);
      if (country !== undefined) bits.push(country);
      const xp = formatNumber(user.xp);
      if (xp !== undefined) bits.push(`XP ${xp}`);
      if (user.supporter === true) bits.push("supporter");
      lines.push(`${index + 1}. ${text(user.username) ?? "unknown"} — ${bits.join(" | ")}`);
    });
  }
  lines.push("Note: TETR.IO user search looks up linked social connections only. Use get_user for a known username.");
  return lines.join("\n");
}

export async function getLeaderboard(client: TetrioClient, options: LeaderboardOptions): Promise<string> {
  const board = normalizeEnum(options.board, LEADERBOARD_BOARDS, "board");
  const limit = normalizeLimit(options.limit, 25, 100);
  const cursor = normalizeCursor(options.after, options.before);
  let country: string | undefined;
  if (options.country !== undefined) {
    const cleaned = options.country.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(cleaned)) throw new TetrioError("country must be a two-letter country code, for example US or KR.");
    country = cleaned;
  }
  const data = obj(
    await client.request(`/users/by/${board}`, {
      limit,
      country,
      after: cursor.after,
      before: cursor.before,
    }),
  );
  const entries = list(data.entries);
  const header = `Leaderboard: ${board}${country !== undefined ? ` (${country})` : ""} — showing ${entries.length} entries${cursorSuffix(cursor)}`;
  if (entries.length === 0) return `${header}\nNo leaderboard entries returned.`;
  const lines = [header];
  entries.forEach((raw, index) => {
    const entry = obj(raw);
    const username = text(entry.username) ?? "unknown";
    const userCountry = text(entry.country);
    const parts: string[] = [];
    const league = obj(entry.league);
    const rank = text(league.rank);
    if (rank !== undefined) parts.push(`rank ${rank}`);
    const tr = formatNumber(league.tr);
    if (tr !== undefined) parts.push(`TR ${tr}`);
    const glicko = formatFixed(league.glicko, 2);
    if (glicko !== undefined) parts.push(`Glicko ${glicko}`);
    const gxe = formatGxe(league.gxe);
    if (gxe !== undefined) parts.push(`GXE ${gxe}`);
    const apm = formatFixed(league.apm, 1);
    if (apm !== undefined) parts.push(`APM ${apm}`);
    const pps = formatFixed(league.pps, 2);
    if (pps !== undefined) parts.push(`PPS ${pps}`);
    const vs = formatFixed(league.vs, 1);
    if (vs !== undefined) parts.push(`VS ${vs}`);
    const xp = formatNumber(entry.xp);
    if (xp !== undefined) parts.push(`XP ${xp}`);
    const ar = formatNumber(entry.ar);
    if (ar !== undefined) parts.push(`AR ${ar}`);
    if (entry.supporter === true) parts.push("supporter");
    lines.push(`${index + 1}. ${username}${userCountry !== undefined ? ` (${userCountry})` : ""} — ${parts.join(" | ")}`);
  });
  const next = nextCursorLine(entries);
  if (next !== undefined) lines.push(next);
  return lines.join("\n");
}

export async function getUserRecords(
  client: TetrioClient,
  username: string,
  options: UserRecordsOptions,
): Promise<string> {
  const user = normalizeUser(username);
  const gamemode = normalizeEnum(options.gamemode, RECORD_MODES, "gamemode");
  const leaderboard =
    options.leaderboard === undefined
      ? "top"
      : normalizeEnum(options.leaderboard, USER_RECORD_BOARDS, "leaderboard");
  const limit = normalizeLimit(options.limit, 10, 100);
  const cursor = normalizeCursor(options.after, options.before);
  const data = obj(
    await client.request(`/users/${encodeURIComponent(user)}/records/${gamemode}/${leaderboard}`, {
      limit,
      after: cursor.after,
      before: cursor.before,
    }),
  );
  const entries = list(data.entries);
  const header = `Records for ${user} (${gamemode}, ${leaderboard}) — showing ${entries.length} entries${cursorSuffix(cursor)}`;
  if (entries.length === 0) return `${header}\nNo records found.`;
  const lines = [header];
  entries.forEach((raw, index) => lines.push(formatRecordLine(raw, index + 1, false)));
  const next = nextCursorLine(entries);
  if (next !== undefined) lines.push(next);
  return lines.join("\n");
}

export async function getRecords(client: TetrioClient, options: RecordsOptions): Promise<string> {
  const leaderboard = options.leaderboard.trim();
  if (!/^[A-Za-z0-9_]{1,80}(?:@[A-Za-z0-9_-]{1,40})?$/.test(leaderboard)) {
    throw new TetrioError('leaderboard must look like "40l_global", "blitz_country_US", or "zenith_global@2024w31".');
  }
  const limit = normalizeLimit(options.limit, 25, 100);
  const cursor = normalizeCursor(options.after, options.before);
  const data = obj(
    await client.request(`/records/${encodeURIComponent(leaderboard)}`, {
      limit,
      after: cursor.after,
      before: cursor.before,
    }),
  );
  const entries = list(data.entries);
  const header = `Records: ${leaderboard} — showing ${entries.length} entries${cursorSuffix(cursor)}`;
  if (entries.length === 0) return `${header}\nNo records returned.`;
  const lines = [header];
  entries.forEach((raw, index) => lines.push(formatRecordLine(raw, index + 1, true)));
  const next = nextCursorLine(entries);
  if (next !== undefined) lines.push(next);
  return lines.join("\n");
}

export async function getNews(client: TetrioClient, options: NewsOptions = {}): Promise<string> {
  let stream: string | undefined;
  if (options.stream !== undefined) {
    stream = options.stream.trim();
    if (!/^[A-Za-z0-9_]{1,100}$/.test(stream)) {
      throw new TetrioError('stream must be "global" or "user_<id>".');
    }
  }
  const limit = normalizeLimit(options.limit, 25, 100);
  const data = obj(
    await client.request(stream === undefined ? "/news/" : `/news/${encodeURIComponent(stream)}`, { limit }),
  );
  const news = list(data.news);
  const header =
    stream === undefined
      ? `Latest news (all streams): ${news.length} items`
      : `News for ${stream}: ${news.length} items`;
  if (news.length === 0) return `${header}\nNo news items returned.`;
  const lines = [header];
  news.forEach((raw, index) => {
    const item = obj(raw);
    const type = text(item.type) ?? "news";
    const ts = text(item.ts) ?? "unknown time";
    const itemStream = text(item.stream) ?? "unknown stream";
    const payload = obj(item.data);
    const bits: string[] = [];
    const username = text(payload.username);
    if (username !== undefined) bits.push(username);
    const gametype = text(payload.gametype);
    if (gametype !== undefined) bits.push(gametype);
    const rank = text(payload.rank);
    if (rank !== undefined) bits.push(`rank ${rank}`);
    const result = formatFixed(payload.result, 2);
    if (result !== undefined) bits.push(`result ${result}`);
    const replay = text(payload.replayid);
    if (replay !== undefined) bits.push(`replay ${replay}`);
    if (bits.length === 0) {
      const generic = Object.entries(payload)
        .map(([key, value]) => `${key}=${text(value) ?? "?"}`)
        .join(" | ");
      if (generic !== "") bits.push(generic);
    }
    lines.push(
      `${index + 1}. [${ts}] ${type} (${itemStream})${bits.length > 0 ? ` — ${bits.join(" | ")}` : ""}`,
    );
  });
  return lines.join("\n");
}

export async function getAchievements(
  client: TetrioClient,
  username: string,
  options: AchievementsOptions = {},
): Promise<string> {
  const user = normalizeUser(username);
  const limit = normalizeLimit(options.limit, 20, 100);
  const offset = normalizeOffset(options.offset);
  const raw = await client.request(`/users/${encodeURIComponent(user)}/summaries/achievements`);
  return formatAchievementsData(user, raw, limit, offset);
}
