export class AwacyError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "AwacyError";
    this.status = status;
  }
}

export interface AwacyClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  defaultCacheTtlMs?: number;
  baseUrl?: string;
}

export type GameStatus = "Supported" | "Running" | "Broken" | "Denied" | "Planned";

export interface GameNote {
  text: string;
  url?: string;
}

export interface GameUpdate {
  name?: string;
  date?: string;
  reference?: string;
}

export interface Game {
  name: string;
  slug?: string;
  native: boolean;
  status: GameStatus;
  anticheats: string[];
  notes: GameNote[];
  updates: GameUpdate[];
  url?: string;
  reference?: string;
  dateChanged?: string;
}

export interface SearchGamesOptions {
  query?: string;
  status?: string;
  anticheat?: string;
  native?: boolean;
  limit?: number;
  offset?: number;
}

export interface GetStatusOptions {
  game: string;
}

export interface ListByAnticheatOptions {
  anticheat: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export interface ListLinuxNativeOptions {
  status?: string;
  anticheat?: string;
  limit?: number;
  offset?: number;
}

export interface CompareGamesOptions {
  games: string[];
}

const DATA_URL = "https://raw.githubusercontent.com/AreWeAntiCheatYet/AreWeAntiCheatYet/master/games.json";
const SITE_URL = "https://areweanticheatyet.com/";
const USER_AGENT = "awacy-mcp/1.0.0 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_CACHE_TTL_MS = 3_600_000;
const RETRY_DELAY_MS = 1_000;
const MAX_LIMIT = 500;
const CONTROL_RE = /[\u0000-\u001f]/;
const STATUSES: GameStatus[] = ["Supported", "Running", "Broken", "Denied", "Planned"];

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obj(value: unknown): Obj {
  return isObj(value) ? value : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  return undefined;
}

function cleanText(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 100) {
    throw new AwacyError(`${label} must be 1 to 100 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new AwacyError(`${label} must not contain control characters.`);
  return cleaned;
}

function normalizeLimit(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1 || value > MAX_LIMIT) {
    throw new AwacyError(`limit must be an integer from 1 to ${MAX_LIMIT}.`);
  }
  return value;
}

function normalizeOffset(value: number | undefined): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0) throw new AwacyError("offset must be a non-negative integer.");
  return value;
}

function normalizeStatus(value: string | undefined): GameStatus | undefined {
  if (value === undefined) return undefined;
  const cleaned = value.trim().toLowerCase();
  const found = STATUSES.find((status) => status.toLowerCase() === cleaned);
  if (found === undefined) throw new AwacyError(`status must be one of: ${STATUSES.join(", ")}.`);
  return found;
}

function normalizeNotes(value: unknown): GameNote[] {
  const notes: GameNote[] = [];
  for (const raw of list(value)) {
    if (Array.isArray(raw)) {
      const noteText = text(raw[0]);
      if (noteText === undefined) continue;
      const url = text(raw[1]);
      notes.push(url === undefined ? { text: noteText } : { text: noteText, url });
    } else {
      const noteText = text(raw);
      if (noteText !== undefined) notes.push({ text: noteText });
    }
  }
  return notes;
}

function normalizeUpdates(value: unknown): GameUpdate[] {
  const updates: GameUpdate[] = [];
  for (const raw of list(value)) {
    const entry = obj(raw);
    const update: GameUpdate = {};
    const name = text(entry.name);
    if (name !== undefined) update.name = name;
    const date = text(entry.date);
    if (date !== undefined) update.date = date;
    const reference = text(entry.reference);
    if (reference !== undefined) update.reference = reference;
    if (update.name !== undefined || update.date !== undefined || update.reference !== undefined) updates.push(update);
  }
  return updates;
}

function normalizeGame(value: unknown): Game | undefined {
  const raw = obj(value);
  const name = text(raw.name);
  const status = text(raw.status);
  if (name === undefined || status === undefined) return undefined;
  const normalizedStatus = STATUSES.find((item) => item.toLowerCase() === status.toLowerCase());
  if (normalizedStatus === undefined) return undefined;
  const anticheats = list(raw.anticheats)
    .map((item) => text(item))
    .filter((item): item is string => item !== undefined);
  const game: Game = {
    name,
    native: raw.native === true,
    status: normalizedStatus,
    anticheats,
    notes: normalizeNotes(raw.notes),
    updates: normalizeUpdates(raw.updates),
  };
  const slug = text(raw.slug);
  if (slug !== undefined) game.slug = slug;
  const url = text(raw.url);
  if (url !== undefined) game.url = url;
  const reference = text(raw.reference);
  if (reference !== undefined) game.reference = reference;
  const dateChanged = text(raw.dateChanged);
  if (dateChanged !== undefined) game.dateChanged = dateChanged;
  return game;
}

function friendlyHttpError(status: number): string {
  if (status === 404) return "Are We Anti-Cheat Yet dataset not found (HTTP 404).";
  if (status === 429) return "GitHub raw content rate limit reached (HTTP 429). Wait and retry.";
  if (status >= 500) return `Are We Anti-Cheat Yet dataset server error (HTTP ${status}). Try again later.`;
  return `Are We Anti-Cheat Yet returned HTTP ${status}.`;
}

export class AwacyClient {
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly timeoutMs: number;
  private readonly defaultCacheTtlMs: number;
  private readonly baseUrl: string;
  private gamesCache?: { expiresAt: number; games: Game[] };
  private inflight?: Promise<Game[]>;
  private fetchedAt?: string;

  constructor(options: AwacyClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.defaultCacheTtlMs = options.defaultCacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.baseUrl = options.baseUrl ?? DATA_URL;
  }

  get lastFetchedAt(): string | undefined {
    return this.fetchedAt;
  }

  getGames(): Promise<Game[]> {
    if (this.gamesCache !== undefined && this.now() < this.gamesCache.expiresAt) {
      return Promise.resolve(this.gamesCache.games);
    }
    if (this.inflight !== undefined) return this.inflight;
    this.inflight = this.loadGames().finally(() => {
      this.inflight = undefined;
    });
    return this.inflight;
  }

  private async loadGames(): Promise<Game[]> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await this.sleep(RETRY_DELAY_MS);
      try {
        const response = await this.fetchOnce();
        let payload: unknown;
        try {
          payload = JSON.parse(response.text);
        } catch {
          payload = undefined;
        }
        if (response.status < 200 || response.status >= 300) {
          throw new AwacyError(friendlyHttpError(response.status), response.status);
        }
        if (payload === undefined) {
          throw new AwacyError("Are We Anti-Cheat Yet returned a response that was not valid JSON.");
        }
        if (!Array.isArray(payload)) {
          throw new AwacyError("Are We Anti-Cheat Yet returned an unexpected dataset format.");
        }
        const games = payload
          .map((item) => normalizeGame(item))
          .filter((item): item is Game => item !== undefined);
        if (games.length === 0) {
          throw new AwacyError("Are We Anti-Cheat Yet returned an empty dataset.");
        }
        this.fetchedAt = new Date(this.now()).toISOString();
        this.gamesCache = { expiresAt: this.now() + this.defaultCacheTtlMs, games };
        return games;
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof AwacyError &&
          error.status !== undefined &&
          (error.status === 429 || error.status >= 500);
        if (!retryable) throw error;
      }
    }
    throw lastError;
  }

  private async fetchOnce(): Promise<{ status: number; text: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(this.baseUrl, {
        method: "GET",
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: controller.signal,
      });
      const body = await response.text();
      return { status: response.status, text: body };
    } catch (error) {
      if (controller.signal.aborted) {
        const seconds = this.timeoutMs >= 1000 ? `${Math.round(this.timeoutMs / 1000)}s` : `${this.timeoutMs}ms`;
        throw new AwacyError(`Anti-cheat dataset request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new AwacyError(`Could not reach the anti-cheat dataset: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

function shortDate(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const match = /^\d{4}-\d{2}-\d{2}/.exec(value);
  return match === null ? value : match[0];
}

function formatGameLine(game: Game): string {
  const parts: string[] = [game.name, game.status];
  parts.push(game.native ? "native Linux" : "not native");
  parts.push(game.anticheats.length > 0 ? game.anticheats.join(", ") : "no anti-cheat listed");
  const changed = shortDate(game.dateChanged);
  if (changed !== undefined) parts.push(`changed ${changed}`);
  return parts.join(" | ");
}

function sortByName(games: Game[]): Game[] {
  return [...games].sort((a, b) => a.name.localeCompare(b.name));
}

function applyStatusFilter(games: Game[], status: string | undefined): Game[] {
  const normalized = normalizeStatus(status);
  return normalized === undefined ? games : games.filter((game) => game.status === normalized);
}

function paginate(games: Game[], limit: number, offset: number): { shown: Game[]; remaining: number } {
  const shown = games.slice(offset, offset + limit);
  const remaining = Math.max(0, games.length - offset - shown.length);
  return { shown, remaining };
}

function filterSummary(bits: string[]): string {
  return bits.length > 0 ? `, ${bits.join(", ")}` : "";
}

export async function searchGames(client: AwacyClient, options: SearchGamesOptions = {}): Promise<string> {
  let query: string | undefined;
  if (options.query !== undefined) query = cleanText(options.query, "query");
  let anticheat: string | undefined;
  if (options.anticheat !== undefined) anticheat = cleanText(options.anticheat, "anticheat");
  const status = normalizeStatus(options.status);
  const limit = normalizeLimit(options.limit, 25);
  const offset = normalizeOffset(options.offset);
  const games = await client.getGames();
  const needle = query?.toLowerCase();
  const acNeedle = anticheat?.toLowerCase();
  const filtered = sortByName(
    games.filter((game) => {
      if (status !== undefined && game.status !== status) return false;
      if (options.native !== undefined && game.native !== options.native) return false;
      if (needle !== undefined && !game.name.toLowerCase().includes(needle) && !(game.slug ?? "").toLowerCase().includes(needle)) {
        return false;
      }
      if (acNeedle !== undefined && !game.anticheats.some((item) => item.toLowerCase().includes(acNeedle))) return false;
      return true;
    }),
  );
  const bits: string[] = [];
  if (query !== undefined) bits.push(`query "${query}"`);
  if (status !== undefined) bits.push(`status ${status}`);
  if (anticheat !== undefined) bits.push(`anti-cheat "${anticheat}"`);
  if (options.native !== undefined) bits.push(options.native ? "Linux native" : "not Linux native");
  const { shown, remaining } = paginate(filtered, limit, offset);
  const header = `Games: ${filtered.length} total (showing ${shown.length}, limit ${limit}, offset ${offset}${filterSummary(bits)})`;
  if (shown.length === 0) return `${header}\nNo games matched.`;
  const lines = shown.map((game, index) => `${index + 1}. ${formatGameLine(game)}`);
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return [header, ...lines].join("\n");
}

function matchingGames(games: Game[], query: string): { game?: Game; matches: Game[] } {
  const needle = query.trim().toLowerCase();
  const exact =
    games.find((game) => game.slug?.toLowerCase() === needle) ??
    games.find((game) => game.name.toLowerCase() === needle);
  if (exact !== undefined) return { game: exact, matches: [exact] };
  const partial = sortByName(
    games.filter(
      (game) => game.name.toLowerCase().includes(needle) || (game.slug ?? "").toLowerCase().includes(needle),
    ),
  );
  if (partial.length === 1) return { game: partial[0], matches: partial };
  return { matches: partial };
}

export async function getStatus(client: AwacyClient, options: GetStatusOptions): Promise<string> {
  const query = cleanText(options.game, "game");
  const games = await client.getGames();
  const found = matchingGames(games, query);
  if (found.game === undefined) {
    if (found.matches.length === 0) return `No game found matching "${query}".`;
    const lines = found.matches
      .slice(0, 10)
      .map((game, index) => `${index + 1}. ${formatGameLine(game)}`);
    if (found.matches.length > 10) lines.push(`... ${found.matches.length - 10} more.`);
    return [`Games matching "${query}": ${found.matches.length}`, ...lines, "Use a more exact name."].join("\n");
  }
  const game = found.game;
  const lines: string[] = [
    `Game: ${game.name}`,
    `Status: ${game.status}`,
    `Linux native: ${game.native ? "yes" : "no"}`,
    `Anti-cheat${game.anticheats.length === 1 ? "" : ` (${game.anticheats.length})`}: ${
      game.anticheats.length > 0 ? game.anticheats.join(", ") : "none listed"
    }`,
  ];
  if (game.dateChanged !== undefined) lines.push(`Changed: ${game.dateChanged}`);
  if (game.url !== undefined) lines.push(`Website: ${game.url}`);
  if (game.reference !== undefined) lines.push(`Reference: ${game.reference}`);
  if (game.notes.length > 0) {
    lines.push(`Notes (${game.notes.length}):`);
    for (const note of game.notes) {
      lines.push(`- ${note.text}${note.url !== undefined ? ` (${note.url})` : ""}`);
    }
  }
  if (game.updates.length > 0) {
    lines.push(`Updates (${game.updates.length}):`);
    for (const update of game.updates) {
      const parts = [update.date, update.name, update.reference].filter((part): part is string => part !== undefined);
      lines.push(`- ${parts.join(" | ")}`);
    }
  }
  return lines.join("\n");
}

export async function listByAnticheat(client: AwacyClient, options: ListByAnticheatOptions): Promise<string> {
  const anticheat = cleanText(options.anticheat, "anticheat");
  const status = normalizeStatus(options.status);
  const limit = normalizeLimit(options.limit, 25);
  const offset = normalizeOffset(options.offset);
  const games = await client.getGames();
  const needle = anticheat.toLowerCase();
  const filtered = sortByName(
    games.filter(
      (game) =>
        (status === undefined || game.status === status) &&
        game.anticheats.some((item) => item.toLowerCase().includes(needle)),
    ),
  );
  const bits: string[] = [];
  if (status !== undefined) bits.push(`status ${status}`);
  const { shown, remaining } = paginate(filtered, limit, offset);
  const header = `Games with anti-cheat "${anticheat}": ${filtered.length} total (showing ${shown.length}, limit ${limit}, offset ${offset}${filterSummary(bits)})`;
  if (shown.length === 0) return `${header}\nNo games found with that anti-cheat.`;
  const lines = shown.map((game, index) => `${index + 1}. ${formatGameLine(game)}`);
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return [header, ...lines].join("\n");
}

export async function listLinuxNative(client: AwacyClient, options: ListLinuxNativeOptions = {}): Promise<string> {
  const status = normalizeStatus(options.status);
  let anticheat: string | undefined;
  if (options.anticheat !== undefined) anticheat = cleanText(options.anticheat, "anticheat");
  const limit = normalizeLimit(options.limit, 25);
  const offset = normalizeOffset(options.offset);
  const games = await client.getGames();
  const needle = anticheat?.toLowerCase();
  const filtered = sortByName(
    games.filter((game) => {
      if (!game.native) return false;
      if (status !== undefined && game.status !== status) return false;
      if (needle !== undefined && !game.anticheats.some((item) => item.toLowerCase().includes(needle))) return false;
      return true;
    }),
  );
  const bits: string[] = [];
  if (status !== undefined) bits.push(`status ${status}`);
  if (anticheat !== undefined) bits.push(`anti-cheat "${anticheat}"`);
  const { shown, remaining } = paginate(filtered, limit, offset);
  const header = `Linux-native games: ${filtered.length} total (showing ${shown.length}, limit ${limit}, offset ${offset}${filterSummary(bits)})`;
  if (shown.length === 0) return `${header}\nNo Linux-native games matched.`;
  const lines = shown.map((game, index) => `${index + 1}. ${formatGameLine(game)}`);
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return [header, ...lines].join("\n");
}

function resolveForCompare(games: Game[], raw: string): Game {
  const query = cleanText(raw, "game name");
  const found = matchingGames(games, query);
  if (found.game !== undefined) return found.game;
  if (found.matches.length === 0) throw new AwacyError(`Game not found: "${query}". Use search_games to find exact names.`);
  const names = found.matches.slice(0, 5).map((game) => game.name).join("; ");
  throw new AwacyError(`Multiple games match "${query}": ${names}. Use a more exact name.`);
}

export async function compareGames(client: AwacyClient, options: CompareGamesOptions): Promise<string> {
  if (!Array.isArray(options.games) || options.games.length < 2 || options.games.length > 5) {
    throw new AwacyError("games must contain 2 to 5 game names.");
  }
  for (const name of options.games) {
    if (typeof name !== "string") throw new AwacyError("games must contain 2 to 5 game names.");
    cleanText(name, "game name");
  }
  const games = await client.getGames();
  const picked = options.games.map((name) => resolveForCompare(games, name));
  const lines = picked.map((game, index) => `${index + 1}. ${formatGameLine(game)}`);
  return [`Comparison: ${picked.length} games`, ...lines].join("\n");
}

export async function datasetInfo(client: AwacyClient): Promise<string> {
  const games = await client.getGames();
  const counts = new Map<GameStatus, number>(STATUSES.map((status) => [status, 0]));
  const anticheats = new Set<string>();
  let native = 0;
  let latest: string | undefined;
  let latestTime = Number.NEGATIVE_INFINITY;
  for (const game of games) {
    counts.set(game.status, (counts.get(game.status) ?? 0) + 1);
    for (const item of game.anticheats) anticheats.add(item);
    if (game.native) native += 1;
    if (game.dateChanged !== undefined) {
      const parsed = Date.parse(game.dateChanged);
      if (!Number.isNaN(parsed) && parsed > latestTime) {
        latestTime = parsed;
        latest = game.dateChanged;
      }
    }
  }
  const statusLine = STATUSES.map((status) => `${status} ${counts.get(status) ?? 0}`).join(" | ");
  const lines = [
    "Dataset: Are We Anti-Cheat Yet (games.json)",
    `Games: ${games.length}`,
    `Status: ${statusLine}`,
    `Linux native: ${native}`,
    `Anti-cheats: ${anticheats.size} distinct`,
  ];
  if (latest !== undefined) lines.push(`Latest game change: ${latest}`);
  if (client.lastFetchedAt !== undefined) lines.push(`Dataset fetched: ${client.lastFetchedAt}`);
  lines.push(`Source: ${DATA_URL}`);
  lines.push(`Site: ${SITE_URL}`);
  return lines.join("\n");
}
