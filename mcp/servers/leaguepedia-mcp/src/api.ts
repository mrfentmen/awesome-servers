export class LeaguepediaError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "LeaguepediaError";
    this.status = status;
  }
}

export interface LeaguepediaClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  minIntervalMs?: number;
  defaultCacheTtlMs?: number;
  baseUrl?: string;
}

export interface CargoQueryOptions {
  tables: string;
  fields: string;
  where?: string;
  order_by?: string;
  limit?: number;
  offset?: number;
}

export interface ListTablesOptions {
  filter?: string;
  limit?: number;
}

export interface QueryTableOptions {
  table: string;
  fields: string;
  where?: string;
  orderBy?: string;
  limit?: number;
  offset?: number;
}

export interface TournamentsOptions {
  name?: string;
  league?: string;
  region?: string;
  year?: number;
  limit?: number;
  offset?: number;
}

export interface MatchesOptions {
  team?: string;
  tournament?: string;
  start?: string;
  end?: string;
  limit?: number;
  offset?: number;
}

export interface TeamOptions {
  name: string;
  includePlayers?: boolean;
}

export interface PlayerOptions {
  name: string;
}

export interface ScoreboardOptions {
  gameId?: string;
  matchId?: string;
  tournament?: string;
  player?: string;
  team?: string;
  start?: string;
  end?: string;
  limit?: number;
  offset?: number;
}

const API_BASE = "https://lol.fandom.com/api.php";
const WIKI_BASE = "https://lol.fandom.com/wiki/";
const USER_AGENT = "leaguepedia-mcp/1.0.0 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MIN_INTERVAL_MS = 1_500;
const DEFAULT_CACHE_TTL_MS = 300_000;
const TABLES_CACHE_TTL_MS = 3_600_000;
const RETRY_DELAY_MS = 2_000;
const MAX_LIMIT = 500;

type Obj = Record<string, unknown>;
type QueryValue = string | number | boolean | undefined;

const FIELD_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ORDER_RE = /^[A-Za-z_][A-Za-z0-9_]*(\s+(ASC|DESC))?(\s*,\s*[A-Za-z_][A-Za-z0-9_]*(\s+(ASC|DESC))?)*$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CONTROL_RE = /[\u0000-\u001f]/;

function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obj(value: unknown): Obj {
  return isObj(value) ? value : {};
}

function text(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function toNum(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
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

function sqlString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function normalizeName(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 120) {
    throw new LeaguepediaError(`${label} must be 1 to 120 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) {
    throw new LeaguepediaError(`${label} must not contain control characters.`);
  }
  return cleaned;
}

function normalizeLimit(value: number | undefined, fallback: number, maximum: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new LeaguepediaError(`limit must be an integer from 1 to ${maximum}.`);
  }
  return value;
}

function normalizeOffset(value: number | undefined): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0) {
    throw new LeaguepediaError("offset must be a non-negative integer.");
  }
  return value;
}

function normalizeDate(value: string, label: string): string {
  const cleaned = value.trim();
  if (!DATE_RE.test(cleaned)) {
    throw new LeaguepediaError(`${label} must be a date in YYYY-MM-DD format.`);
  }
  const date = new Date(`${cleaned}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== cleaned) {
    throw new LeaguepediaError(`${label} must be a real calendar date in YYYY-MM-DD format.`);
  }
  return cleaned;
}

function normalizeFields(value: string): string {
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0 || parts.length > 50 || parts.some((part) => !FIELD_RE.test(part))) {
    throw new LeaguepediaError('fields must be a comma-separated list of field names, for example "Name,Region".');
  }
  return [...new Set(parts)].join(",");
}

function normalizeWhere(value: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 500) {
    throw new LeaguepediaError("where must be 1 to 500 characters.");
  }
  if (CONTROL_RE.test(cleaned)) {
    throw new LeaguepediaError("where must not contain control characters.");
  }
  if (/;|--|\/\*|\*\/|#/.test(cleaned)) {
    throw new LeaguepediaError('where must not contain ";", "--", "/*", "*/", or "#".');
  }
  return cleaned;
}

function normalizeOrderBy(value: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 200 || !ORDER_RE.test(cleaned)) {
    throw new LeaguepediaError('orderBy must be one or more field names with optional ASC or DESC, for example "DateStart DESC".');
  }
  return cleaned;
}

function pageUrl(page: string | undefined): string | undefined {
  if (page === undefined) return undefined;
  return `${WIKI_BASE}${page
    .replace(/ /g, "_")
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")}`;
}

function formatCount(value: unknown): string | undefined {
  const number = toNum(value);
  return number === undefined ? undefined : number.toLocaleString("en-US");
}

function cargoRows(payload: unknown): Obj[] {
  const body = obj(payload);
  const raw = Array.isArray(body.cargoquery) ? body.cargoquery : [];
  return raw.map((item) => {
    const entry = obj(item);
    const row = isObj(entry.title) ? entry.title : entry;
    const out: Obj = {};
    for (const [key, value] of Object.entries(row)) {
      out[key.replace(/\s+/g, "_")] = value;
    }
    return out;
  });
}

function apiError(error: Obj): LeaguepediaError {
  if (text(error.code) === "ratelimited") {
    return new LeaguepediaError(
      "Leaguepedia rate limit reached. Anonymous Cargo requests can be limited to about one request per minute. Wait and retry.",
      429,
    );
  }
  const info = text(error.info) ?? text(error.code) ?? "Unknown error";
  return new LeaguepediaError(`Leaguepedia API error: ${info}`);
}

function friendlyHttpError(status: number, message: string | undefined): string {
  const detail = message?.replace(/\.+$/, "");
  if (status === 404) return `Leaguepedia resource not found (HTTP 404): ${detail ?? "Not found"}.`;
  if (status === 429) {
    return "Leaguepedia rate limit reached (HTTP 429). Anonymous Cargo requests can be limited to about one request per minute. Wait and retry.";
  }
  if (status >= 500) return `Leaguepedia server error (HTTP ${status}). Try again later.`;
  return `Leaguepedia returned HTTP ${status}${detail ? `: ${detail}` : ""}.`;
}

function parseHttpErrorMessage(payload: unknown): string | undefined {
  const error = obj(obj(payload).error);
  return text(error.info) ?? text(error.code) ?? text(obj(payload).message);
}

export class LeaguepediaClient {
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

  constructor(options: LeaguepediaClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
    this.defaultCacheTtlMs = options.defaultCacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.baseUrl = (options.baseUrl ?? API_BASE).replace(/\/+$/, "");
  }

  request(query: Record<string, QueryValue>, ttlMs = this.defaultCacheTtlMs): Promise<unknown> {
    const qs = buildQuery({ format: "json", ...query });
    const cached = this.cache.get(qs);
    if (cached !== undefined && this.now() < cached.expiresAt) return Promise.resolve(cached.data);
    const run = this.gate.then(() => this.fetchWithRetry(qs, ttlMs));
    this.gate = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async listTables(): Promise<string[]> {
    const payload = await this.request({ action: "cargotables" }, TABLES_CACHE_TTL_MS);
    const names = obj(payload).cargotables;
    if (!Array.isArray(names)) throw new LeaguepediaError("Leaguepedia returned no Cargo table list.");
    return names
      .filter((name): name is string => typeof name === "string" && name.length > 0)
      .sort((a, b) => a.localeCompare(b));
  }

  async cargoQuery(options: CargoQueryOptions): Promise<Obj[]> {
    const payload = await this.request({
      action: "cargoquery",
      tables: options.tables,
      fields: options.fields,
      where: options.where,
      order_by: options.order_by,
      limit: options.limit,
      offset: options.offset,
    });
    return cargoRows(payload);
  }

  private async fetchWithRetry(qs: string, ttlMs: number): Promise<unknown> {
    const cached = this.cache.get(qs);
    if (cached !== undefined && this.now() < cached.expiresAt) return cached.data;
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await this.sleep(RETRY_DELAY_MS);
      await this.pace();
      try {
        const response = await this.fetchOnce(`${this.baseUrl}?${qs}`);
        let payload: unknown;
        try {
          payload = JSON.parse(response.text);
        } catch {
          payload = undefined;
        }
        if (response.status < 200 || response.status >= 300) {
          throw new LeaguepediaError(
            friendlyHttpError(response.status, parseHttpErrorMessage(payload)),
            response.status,
          );
        }
        if (payload === undefined) {
          throw new LeaguepediaError("Leaguepedia returned a response that was not valid JSON.");
        }
        const body = obj(payload);
        if (isObj(body.error)) throw apiError(body.error);
        if (body.cargotables === undefined && body.cargoquery === undefined) {
          throw new LeaguepediaError("Leaguepedia returned an unexpected response.");
        }
        this.cache.set(qs, { expiresAt: this.now() + ttlMs, data: payload });
        return payload;
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof LeaguepediaError &&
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
        throw new LeaguepediaError(`Leaguepedia request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new LeaguepediaError(`Could not reach Leaguepedia: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

function formatGenericRow(row: Obj): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(row)) {
    if (key.endsWith("__precision")) continue;
    const shown = text(value);
    if (shown !== undefined) parts.push(`${key}: ${shown}`);
  }
  return parts.length > 0 ? parts.join(" | ") : "(empty row)";
}

export async function listTables(client: LeaguepediaClient, options: ListTablesOptions = {}): Promise<string> {
  const limit = normalizeLimit(options.limit, 100, MAX_LIMIT);
  let filter: string | undefined;
  if (options.filter !== undefined) {
    filter = options.filter.trim();
    if (filter.length === 0 || filter.length > 60) {
      throw new LeaguepediaError("filter must be 1 to 60 characters.");
    }
  }
  const all = await client.listTables();
  const needle = filter?.toLowerCase();
  const matched = needle === undefined ? all : all.filter((name) => name.toLowerCase().includes(needle));
  const shown = matched.slice(0, limit);
  const header = `Cargo tables: ${matched.length}${needle !== undefined ? ` matching "${filter}"` : ""} of ${all.length} total (showing ${shown.length})`;
  if (shown.length === 0) return `${header}\nNo Cargo tables matched.`;
  const lines = shown.map((name, index) => `${index + 1}. ${name}`);
  if (matched.length > shown.length) {
    lines.push(`... ${matched.length - shown.length} more. Raise limit or add a filter.`);
  }
  return [header, ...lines].join("\n");
}

async function resolveTable(client: LeaguepediaClient, rawTable: string): Promise<string> {
  const table = rawTable.trim();
  if (!FIELD_RE.test(table)) {
    throw new LeaguepediaError('table must be a Cargo table name made of letters, numbers, and "_".');
  }
  const all = await client.listTables();
  const exact = all.find((name) => name === table);
  if (exact !== undefined) return exact;
  const folded = all.find((name) => name.toLowerCase() === table.toLowerCase());
  if (folded !== undefined) return folded;
  throw new LeaguepediaError(`Unknown Cargo table "${table}". Use list_tables to see valid table names.`);
}

export async function queryTable(client: LeaguepediaClient, options: QueryTableOptions): Promise<string> {
  const rawTable = options.table.trim();
  if (!FIELD_RE.test(rawTable)) {
    throw new LeaguepediaError('table must be a Cargo table name made of letters, numbers, and "_".');
  }
  const fields = normalizeFields(options.fields);
  const where = options.where === undefined ? undefined : normalizeWhere(options.where);
  const orderBy = options.orderBy === undefined ? undefined : normalizeOrderBy(options.orderBy);
  const limit = normalizeLimit(options.limit, 50, MAX_LIMIT);
  const offset = normalizeOffset(options.offset);
  const table = await resolveTable(client, rawTable);
  const rows = await client.cargoQuery({ tables: table, fields, where, order_by: orderBy, limit, offset });
  const header = `Rows from ${table}: ${rows.length} (limit ${limit}, offset ${offset}${where !== undefined ? `, where ${where}` : ""}${orderBy !== undefined ? `, order by ${orderBy}` : ""})`;
  if (rows.length === 0) return `${header}\nNo rows returned.`;
  const lines = rows.map((row, index) => `${index + 1}. ${formatGenericRow(row)}`);
  return [header, ...lines].join("\n");
}

function formatTournament(row: Obj): string {
  const name = text(row.Name) ?? "Unnamed tournament";
  const parts: string[] = [];
  const league = text(row.League);
  if (league !== undefined) parts.push(league);
  const region = text(row.Region);
  if (region !== undefined) parts.push(region);
  parts.push(`start ${text(row.DateStart) ?? "unknown"}`);
  const level = text(row.TournamentLevel);
  if (level !== undefined) parts.push(level);
  if (text(row.IsPlayoffs) === "1") parts.push("playoffs");
  const prize = text(row.Prizepool);
  if (prize !== undefined) {
    const currency = text(row.Currency);
    parts.push(`prize ${prize}${currency !== undefined ? ` ${currency}` : ""}`);
  }
  const page = text(row.OverviewPage);
  if (page !== undefined) parts.push(`page ${page}`);
  return `${name} | ${parts.join(" | ")}`;
}

export async function getTournaments(client: LeaguepediaClient, options: TournamentsOptions = {}): Promise<string> {
  const conditions: string[] = [];
  const bits: string[] = [];
  if (options.name !== undefined) {
    const value = normalizeName(options.name, "name");
    conditions.push(`Name LIKE ${sqlString(`%${value}%`)}`);
    bits.push(`name "${value}"`);
  }
  if (options.league !== undefined) {
    const value = normalizeName(options.league, "league");
    conditions.push(`League LIKE ${sqlString(`%${value}%`)}`);
    bits.push(`league "${value}"`);
  }
  if (options.region !== undefined) {
    const value = normalizeName(options.region, "region");
    conditions.push(`Region LIKE ${sqlString(`%${value}%`)}`);
    bits.push(`region "${value}"`);
  }
  if (options.year !== undefined) {
    if (!Number.isInteger(options.year) || options.year < 2009 || options.year > 2100) {
      throw new LeaguepediaError("year must be an integer from 2009 to 2100.");
    }
    conditions.push(`Year = ${sqlString(String(options.year))}`);
    bits.push(`year ${options.year}`);
  }
  const limit = normalizeLimit(options.limit, 20, 100);
  const offset = normalizeOffset(options.offset);
  const rows = await client.cargoQuery({
    tables: "Tournaments",
    fields: "Name,OverviewPage,DateStart,League,Region,Prizepool,Currency,TournamentLevel,IsPlayoffs,Year",
    where: conditions.length > 0 ? conditions.join(" AND ") : undefined,
    order_by: "DateStart DESC",
    limit,
    offset,
  });
  const header = `Tournaments: ${rows.length}${bits.length > 0 ? ` (${bits.join(", ")})` : ""} (limit ${limit}, offset ${offset})`;
  if (rows.length === 0) return `${header}\nNo tournaments found.`;
  const lines = rows.map((row, index) => `${index + 1}. ${formatTournament(row)}`);
  return [header, ...lines].join("\n");
}

function formatMatch(row: Obj): string {
  const team1 = text(row.Team1) ?? "TBD";
  const team2 = text(row.Team2) ?? "TBD";
  const final1 = text(row.Team1Final) ?? team1;
  const final2 = text(row.Team2Final) ?? team2;
  const date = text(row.DateTime_UTC) ?? "time TBD";
  const bits: string[] = [`${team1} vs ${team2}`];
  const score1 = text(row.Team1Score);
  const score2 = text(row.Team2Score);
  if (score1 !== undefined && score2 !== undefined) bits.push(`score ${score1}-${score2}`);
  const winner = text(row.Winner);
  if (winner === "1") bits.push(`winner ${final1}`);
  else if (winner === "2") bits.push(`winner ${final2}`);
  else if (winner !== undefined) bits.push(`winner ${winner}`);
  else bits.push("winner TBD");
  const bestOf = text(row.BestOf);
  if (bestOf !== undefined) bits.push(`Bo${bestOf}`);
  const page = text(row.OverviewPage);
  if (page !== undefined) bits.push(page);
  const tab = text(row.Tab);
  if (tab !== undefined) bits.push(tab);
  const matchId = text(row.MatchId);
  if (matchId !== undefined) bits.push(`match ${matchId}`);
  return `${date} | ${bits.join(" | ")}`;
}

export async function getMatches(client: LeaguepediaClient, options: MatchesOptions = {}): Promise<string> {
  const conditions: string[] = [];
  const bits: string[] = [];
  if (options.team !== undefined) {
    const value = normalizeName(options.team, "team");
    const like = sqlString(`%${value}%`);
    conditions.push(`(Team1 LIKE ${like} OR Team2 LIKE ${like} OR Team1Final LIKE ${like} OR Team2Final LIKE ${like})`);
    bits.push(`team "${value}"`);
  }
  if (options.tournament !== undefined) {
    const value = normalizeName(options.tournament, "tournament");
    conditions.push(`OverviewPage LIKE ${sqlString(`%${value}%`)}`);
    bits.push(`tournament "${value}"`);
  }
  let startDate: string | undefined;
  let endDate: string | undefined;
  if (options.start !== undefined) {
    startDate = normalizeDate(options.start, "start");
    conditions.push(`DateTime_UTC >= ${sqlString(`${startDate} 00:00:00`)}`);
    bits.push(`from ${startDate}`);
  }
  if (options.end !== undefined) {
    endDate = normalizeDate(options.end, "end");
    conditions.push(`DateTime_UTC <= ${sqlString(`${endDate} 23:59:59`)}`);
    bits.push(`to ${endDate}`);
  }
  if (startDate !== undefined && endDate !== undefined && startDate > endDate) {
    throw new LeaguepediaError("start must be on or before end.");
  }
  const limit = normalizeLimit(options.limit, 20, 100);
  const offset = normalizeOffset(options.offset);
  const rows = await client.cargoQuery({
    tables: "MatchSchedule",
    fields: "Team1,Team2,Team1Final,Team2Final,Team1Score,Team2Score,Winner,DateTime_UTC,BestOf,Tab,OverviewPage,MatchId",
    where: conditions.length > 0 ? conditions.join(" AND ") : undefined,
    order_by: "DateTime_UTC DESC",
    limit,
    offset,
  });
  const header = `Matches: ${rows.length}${bits.length > 0 ? ` (${bits.join(", ")})` : ""} (limit ${limit}, offset ${offset})`;
  if (rows.length === 0) return `${header}\nNo matches found.`;
  const lines = rows.map((row, index) => `${index + 1}. ${formatMatch(row)}`);
  return [header, ...lines].join("\n");
}

function formatTeamLine(row: Obj): string {
  const name = text(row.Name) ?? "unknown";
  const parts: string[] = [name];
  const short = text(row.Short);
  if (short !== undefined && short !== name) parts.push(`short ${short}`);
  const region = text(row.Region);
  if (region !== undefined) parts.push(region);
  const location = text(row.Location);
  if (location !== undefined) parts.push(location);
  if (text(row.IsDisbanded) === "1") parts.push("disbanded");
  return parts.join(" | ");
}

export async function getTeam(client: LeaguepediaClient, options: TeamOptions): Promise<string> {
  const name = normalizeName(options.name, "name");
  const rows = await client.cargoQuery({
    tables: "Teams",
    fields: "Name,OverviewPage,Short,Location,Region,OrganizationPage,IsDisbanded,RenamedTo",
    where: `Name LIKE ${sqlString(`%${name}%`)}`,
    order_by: "Name ASC",
    limit: 5,
  });
  if (rows.length === 0) return `No team found matching "${name}".`;
  const exact = rows.find((row) => text(row.Name)?.toLowerCase() === name.toLowerCase());
  const team = exact ?? (rows.length === 1 ? rows[0] : undefined);
  if (team === undefined) {
    const lines = rows.map((row, index) => `${index + 1}. ${formatTeamLine(row)}`);
    return [`Teams matching "${name}": ${rows.length}`, ...lines, "Use a more exact name."].join("\n");
  }
  const teamName = text(team.Name) ?? name;
  const lines: string[] = [`Team: ${teamName}`];
  const short = text(team.Short);
  if (short !== undefined && short !== teamName) lines.push(`Short: ${short}`);
  const region = text(team.Region) ?? "unknown region";
  const location = text(team.Location) ?? "unknown location";
  lines.push(`Region: ${region} | Location: ${location}`);
  const org = text(team.OrganizationPage);
  if (org !== undefined) lines.push(`Organization: ${org}`);
  const status: string[] = [text(team.IsDisbanded) === "1" ? "disbanded" : "active"];
  const renamed = text(team.RenamedTo);
  if (renamed !== undefined) status.push(`renamed to ${renamed}`);
  lines.push(`Status: ${status.join(" | ")}`);
  const url = pageUrl(text(team.OverviewPage));
  if (url !== undefined) lines.push(`Page: ${url}`);
  if (options.includePlayers !== false) {
    const roster = await client.cargoQuery({
      tables: "Players",
      fields: "Player,Role,Country,Birthdate,IsSubstitute,IsTrainee",
      where: `Team = ${sqlString(teamName)}`,
      order_by: "Role ASC,Player ASC",
      limit: 20,
    });
    if (roster.length === 0) {
      lines.push("Roster: no players listed.");
    } else {
      lines.push(`Roster (${roster.length}):`);
      for (const row of roster) {
        const bits: string[] = [text(row.Player) ?? "unknown"];
        const role = text(row.Role);
        if (role !== undefined) bits.push(role);
        const country = text(row.Country);
        if (country !== undefined) bits.push(country);
        const birth = text(row.Birthdate);
        if (birth !== undefined) bits.push(`born ${birth}`);
        if (text(row.IsSubstitute) === "1") bits.push("substitute");
        if (text(row.IsTrainee) === "1") bits.push("trainee");
        lines.push(`- ${bits.join(" | ")}`);
      }
    }
  }
  return lines.join("\n");
}

function formatPlayerLine(row: Obj): string {
  const parts: string[] = [text(row.Player) ?? "unknown"];
  const team = text(row.Team) ?? text(row.TeamLast);
  if (team !== undefined) parts.push(team);
  const role = text(row.Role) ?? text(row.RoleLast);
  if (role !== undefined) parts.push(role);
  const country = text(row.Country);
  if (country !== undefined) parts.push(country);
  return parts.join(" | ");
}

export async function getPlayer(client: LeaguepediaClient, options: PlayerOptions): Promise<string> {
  const name = normalizeName(options.name, "name");
  const rows = await client.cargoQuery({
    tables: "Players",
    fields: "Player,Team,Role,Country,Residency,TeamLast,RoleLast,IsRetired,IsSubstitute,IsTrainee,Birthdate,Age,OverviewPage",
    where: `Player LIKE ${sqlString(`%${name}%`)}`,
    order_by: "Player ASC",
    limit: 5,
  });
  if (rows.length === 0) return `No player found matching "${name}".`;
  const exact = rows.find((row) => text(row.Player)?.toLowerCase() === name.toLowerCase());
  const player = exact ?? (rows.length === 1 ? rows[0] : undefined);
  if (player === undefined) {
    const lines = rows.map((row, index) => `${index + 1}. ${formatPlayerLine(row)}`);
    return [`Players matching "${name}": ${rows.length}`, ...lines, "Use a more exact name."].join("\n");
  }
  const lines: string[] = [`Player: ${text(player.Player) ?? name}`];
  const team = text(player.Team);
  const lastTeam = text(player.TeamLast);
  const role = text(player.Role);
  const lastRole = text(player.RoleLast);
  const teamText = team ?? (lastTeam !== undefined ? `free agent (last team ${lastTeam})` : "team unknown");
  const roleText = role ?? lastRole;
  lines.push(`Team: ${teamText}${roleText !== undefined ? ` | Role: ${roleText}` : ""}`);
  const country = text(player.Country);
  const residency = text(player.Residency);
  const origin: string[] = [];
  if (country !== undefined) origin.push(country);
  if (residency !== undefined && residency !== country) origin.push(`residency ${residency}`);
  if (origin.length > 0) lines.push(`Country: ${origin.join(" | ")}`);
  const birth = text(player.Birthdate);
  const age = text(player.Age);
  const born: string[] = [];
  if (birth !== undefined) born.push(birth);
  if (age !== undefined) born.push(`age ${age}`);
  if (born.length > 0) lines.push(`Born: ${born.join(" | ")}`);
  lines.push(`Status: ${text(player.IsRetired) === "1" ? "retired" : "active"}`);
  const flags: string[] = [];
  if (text(player.IsSubstitute) === "1") flags.push("substitute");
  if (text(player.IsTrainee) === "1") flags.push("trainee");
  if (flags.length > 0) lines.push(`Role flags: ${flags.join(", ")}`);
  if (team !== undefined && lastTeam !== undefined && lastTeam !== team) lines.push(`Last team: ${lastTeam}`);
  if (role !== undefined && lastRole !== undefined && lastRole !== role) lines.push(`Last role: ${lastRole}`);
  const url = pageUrl(text(player.OverviewPage));
  if (url !== undefined) lines.push(`Page: ${url}`);
  return lines.join("\n");
}

function formatScoreboardRow(row: Obj): string {
  const date = text(row.DateTime_UTC) ?? "time unknown";
  const bits: string[] = [];
  const name = text(row.Name) ?? "unknown";
  const team = text(row.Team) ?? "unknown team";
  const vs = text(row.TeamVs);
  bits.push(vs !== undefined ? `${name} (${team}) vs ${vs}` : `${name} (${team})`);
  const role = text(row.Role);
  const champion = text(row.Champion);
  const hero = [role, champion].filter((part): part is string => part !== undefined);
  if (hero.length > 0) bits.push(hero.join(" "));
  const kills = text(row.Kills);
  const deaths = text(row.Deaths);
  const assists = text(row.Assists);
  if (kills !== undefined || deaths !== undefined || assists !== undefined) {
    bits.push(`${kills ?? "0"}/${deaths ?? "0"}/${assists ?? "0"}`);
  }
  const cs = formatCount(row.CS);
  if (cs !== undefined) bits.push(`CS ${cs}`);
  const gold = formatCount(row.Gold);
  if (gold !== undefined) bits.push(`Gold ${gold}`);
  const result = text(row.PlayerWin);
  if (result === "Yes") bits.push("win");
  else if (result === "No") bits.push("loss");
  const event = text(row.Tournament) ?? text(row.OverviewPage);
  if (event !== undefined) bits.push(event);
  const gameId = text(row.GameId);
  if (gameId !== undefined) bits.push(`game ${gameId}`);
  return `${date} | ${bits.join(" | ")}`;
}

export async function getScoreboard(client: LeaguepediaClient, options: ScoreboardOptions = {}): Promise<string> {
  const conditions: string[] = [];
  const bits: string[] = [];
  if (options.gameId !== undefined) {
    const value = normalizeName(options.gameId, "gameId");
    conditions.push(`GameId = ${sqlString(value)}`);
    bits.push(`game "${value}"`);
  }
  if (options.matchId !== undefined) {
    const value = normalizeName(options.matchId, "matchId");
    conditions.push(`MatchId = ${sqlString(value)}`);
    bits.push(`match "${value}"`);
  }
  if (options.tournament !== undefined) {
    const value = normalizeName(options.tournament, "tournament");
    const like = sqlString(`%${value}%`);
    conditions.push(`(Tournament LIKE ${like} OR OverviewPage LIKE ${like})`);
    bits.push(`tournament "${value}"`);
  }
  if (options.player !== undefined) {
    const value = normalizeName(options.player, "player");
    conditions.push(`Name LIKE ${sqlString(`%${value}%`)}`);
    bits.push(`player "${value}"`);
  }
  if (options.team !== undefined) {
    const value = normalizeName(options.team, "team");
    conditions.push(`Team LIKE ${sqlString(`%${value}%`)}`);
    bits.push(`team "${value}"`);
  }
  let startDate: string | undefined;
  let endDate: string | undefined;
  if (options.start !== undefined) {
    startDate = normalizeDate(options.start, "start");
    conditions.push(`DateTime_UTC >= ${sqlString(`${startDate} 00:00:00`)}`);
    bits.push(`from ${startDate}`);
  }
  if (options.end !== undefined) {
    endDate = normalizeDate(options.end, "end");
    conditions.push(`DateTime_UTC <= ${sqlString(`${endDate} 23:59:59`)}`);
    bits.push(`to ${endDate}`);
  }
  if (startDate !== undefined && endDate !== undefined && startDate > endDate) {
    throw new LeaguepediaError("start must be on or before end.");
  }
  const limit = normalizeLimit(options.limit, 20, 100);
  const offset = normalizeOffset(options.offset);
  const rows = await client.cargoQuery({
    tables: "ScoreboardPlayers",
    fields:
      "Name,Champion,Kills,Deaths,Assists,Gold,CS,Role,Team,TeamVs,Tournament,OverviewPage,GameId,MatchId,DateTime_UTC,PlayerWin",
    where: conditions.length > 0 ? conditions.join(" AND ") : undefined,
    order_by: "DateTime_UTC DESC",
    limit,
    offset,
  });
  const header = `Scoreboard: ${rows.length} player rows${bits.length > 0 ? ` (${bits.join(", ")})` : ""} (limit ${limit}, offset ${offset})`;
  if (rows.length === 0) return `${header}\nNo scoreboard rows found.`;
  const lines = rows.map((row, index) => `${index + 1}. ${formatScoreboardRow(row)}`);
  return [header, ...lines].join("\n");
}
