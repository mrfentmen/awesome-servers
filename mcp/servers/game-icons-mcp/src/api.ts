export class GameIconsError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "GameIconsError";
    this.status = status;
  }
}

export interface GameIconsClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  minIntervalMs?: number;
  indexTtlMs?: number;
}

export interface IconEntry {
  author: string;
  slug: string;
  size?: number;
}

export interface SearchIconsOptions {
  query?: string;
  author?: string;
  limit?: number;
  offset?: number;
}

export interface PngDownload {
  text: string;
  base64: string;
  url: string;
}

const INDEX_URL = "https://data.jsdelivr.com/v1/package/gh/game-icons/icons@master";
const SITE_URL = "https://game-icons.net";
const ASSET_BASE = "https://game-icons.net/icons/ffffff/000000/1x1";
const REPO_BLOB_BASE = "https://github.com/game-icons/icons/blob/master";
const LICENSE_URL = "https://creativecommons.org/licenses/by/3.0/";
const LICENSE_TEXT_URL = "https://github.com/game-icons/icons/blob/master/license.txt";
const USER_AGENT = "game-icons-mcp/1.0.0 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MIN_INTERVAL_MS = 250;
const DEFAULT_INDEX_TTL_MS = 3_600_000;
const RETRY_DELAY_MS = 1_000;
const REPO_SVG_FALLBACK_BASE = "https://cdn.jsdelivr.net/gh/game-icons/icons@master";

// These repo SVGs have no public page or asset on game-icons.net.
const UNPUBLISHED_REPO_ICONS = new Set(["badges", "delapouite/female-vampire"]);

type Obj = Record<string, unknown>;

interface RawResponse {
  bytes: Uint8Array;
  text: string;
  contentType: string;
}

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
  return undefined;
}

function text(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  return undefined;
}

function friendlyHttpError(status: number, url: string): string {
  if (status === 404) return `Game-icons resource not found (HTTP 404): ${url}.`;
  if (status === 429) return "Game-icons rate limit reached (HTTP 429). Wait and retry.";
  if (status >= 500) return `Game-icons server error (HTTP ${status}). Try again later.`;
  return `Game-icons returned HTTP ${status} for ${url}.`;
}

function parseIconIndex(payload: unknown): IconEntry[] {
  const entries: IconEntry[] = [];
  for (const rawDir of list(obj(payload).files)) {
    const dir = obj(rawDir);
    const author = text(dir.name)?.toLowerCase();
    if (author === undefined || !/^[a-z0-9-]+$/.test(author)) continue;
    if (UNPUBLISHED_REPO_ICONS.has(author)) continue;
    const files = list(dir.files);
    if (files.length === 0) continue;
    for (const rawFile of files) {
      const file = obj(rawFile);
      const fileName = text(file.name)?.toLowerCase();
      if (fileName === undefined || !fileName.endsWith(".svg")) continue;
      const slug = fileName.slice(0, -4);
      if (!/^[a-z0-9-]+$/.test(slug)) continue;
      if (UNPUBLISHED_REPO_ICONS.has(`${author}/${slug}`)) continue;
      entries.push({ author, slug, size: toNum(file.size) });
    }
  }
  entries.sort((a, b) => a.author.localeCompare(b.author) || a.slug.localeCompare(b.slug));
  return entries;
}

export class GameIconsClient {
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly timeoutMs: number;
  private readonly minIntervalMs: number;
  private readonly indexTtlMs: number;
  private readonly baseUrl: string;
  private indexCache?: { expiresAt: number; entries: IconEntry[] };
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private gate: Promise<void> = Promise.resolve();

  constructor(options: GameIconsClientOptions & { baseUrl?: string } = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
    this.indexTtlMs = options.indexTtlMs ?? DEFAULT_INDEX_TTL_MS;
    this.baseUrl = (options.baseUrl ?? "https://data.jsdelivr.com/v1/package/gh/game-icons/icons@master").replace(/\/+$/, "");
  }

  async loadIndex(): Promise<IconEntry[]> {
    if (this.indexCache !== undefined && this.now() < this.indexCache.expiresAt) {
      return this.indexCache.entries;
    }
    const indexUrl = this.baseUrl;
    const response = await this.requestRaw(indexUrl, "application/json");
    let payload: unknown;
    try {
      payload = JSON.parse(response.text);
    } catch {
      throw new GameIconsError("Icon index response was not valid JSON.");
    }
    const entries = parseIconIndex(payload);
    if (entries.length === 0) {
      throw new GameIconsError("Icon index returned no icons.");
    }
    this.indexCache = { expiresAt: this.now() + this.indexTtlMs, entries };
    return entries;
  }

  async fetchText(url: string, accept: string): Promise<string> {
    return (await this.requestRaw(url, accept)).text;
  }

  async fetchBytes(url: string, accept: string): Promise<Uint8Array> {
    return (await this.requestRaw(url, accept)).bytes;
  }

  private requestRaw(url: string, accept: string): Promise<RawResponse> {
    const run = this.gate.then(() => this.fetchWithRetry(url, accept));
    this.gate = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async fetchWithRetry(url: string, accept: string): Promise<RawResponse> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await this.sleep(RETRY_DELAY_MS);
      await this.pace();
      try {
        return await this.fetchOnce(url, accept);
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof GameIconsError &&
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

  private async fetchOnce(url: string, accept: string): Promise<RawResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(url, {
        method: "GET",
        headers: { "User-Agent": USER_AGENT, Accept: accept },
        signal: controller.signal,
      });
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!response.ok) {
        throw new GameIconsError(friendlyHttpError(response.status, url), response.status);
      }
      return {
        bytes,
        text: Buffer.from(bytes).toString("utf8"),
        contentType: response.headers.get("content-type") ?? "",
      };
    } catch (error) {
      if (error instanceof GameIconsError) throw error;
      if (controller.signal.aborted) {
        const seconds = this.timeoutMs >= 1000 ? `${Math.round(this.timeoutMs / 1000)}s` : `${this.timeoutMs}ms`;
        throw new GameIconsError(`Game-icons request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new GameIconsError(`Could not reach Game-icons: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return "unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function titleFromSlug(slug: string): string {
  const words = slug.replace(/-/g, " ");
  if (words === "") return slug;
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function pageUrl(entry: IconEntry): string {
  return `${SITE_URL}/1x1/${entry.author}/${entry.slug}.html`;
}

function assetUrl(entry: IconEntry, extension: "svg" | "png"): string {
  return `${ASSET_BASE}/${entry.author}/${entry.slug}.${extension}`;
}

function repoUrl(entry: IconEntry): string {
  return `${REPO_BLOB_BASE}/${entry.author}/${entry.slug}.svg`;
}

function normalizeLimit(value: number | undefined): number {
  if (value === undefined) return 20;
  if (!Number.isInteger(value) || value < 1 || value > 50) {
    throw new GameIconsError("limit must be an integer from 1 to 50.");
  }
  return value;
}

function normalizeOffset(value: number | undefined): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0) {
    throw new GameIconsError("offset must be a non-negative integer.");
  }
  return value;
}

function resolveIcon(entries: IconEntry[], iconRef: string): IconEntry {
  const value = iconRef.trim().toLowerCase();
  if (value === "") {
    throw new GameIconsError('icon is required, for example "andymeneely/police-badge" or "police-badge".');
  }
  if (value.includes("/")) {
    const parts = value.split("/");
    if (parts.length !== 2) {
      throw new GameIconsError(`Invalid icon "${iconRef}". Use "author/slug" or a slug.`);
    }
    const author = parts[0] ?? "";
    const slug = parts[1] ?? "";
    if (!/^[a-z0-9-]{1,100}$/.test(author) || !/^[a-z0-9-]{1,100}$/.test(slug)) {
      throw new GameIconsError(`Invalid icon "${iconRef}". Use "author/slug" or a slug.`);
    }
    const found = entries.find((entry) => entry.author === author && entry.slug === slug);
    if (found === undefined) {
      throw new GameIconsError(`Icon not found: ${author}/${slug}. Use search_icons to find one.`);
    }
    return found;
  }
  if (!/^[a-z0-9-]{1,100}$/.test(value)) {
    throw new GameIconsError(`Invalid icon "${iconRef}". Use "author/slug" or a slug.`);
  }
  const matches = entries.filter((entry) => entry.slug === value);
  if (matches.length === 0) {
    throw new GameIconsError(`Icon not found: ${value}. Use search_icons to find one.`);
  }
  if (matches.length > 1) {
    throw new GameIconsError(
      `Icon slug "${value}" exists for multiple authors: ${matches.map((entry) => entry.author).join(", ")}. Use "author/slug".`,
    );
  }
  const only = matches[0];
  if (only === undefined) {
    throw new GameIconsError(`Icon not found: ${value}. Use search_icons to find one.`);
  }
  return only;
}

function scoreEntry(entry: IconEntry, tokens: string[], normalizedQuery: string): number {
  const slug = entry.slug;
  let score = 0;
  if (normalizedQuery !== "" && (slug === normalizedQuery || slug.replace(/-/g, " ") === normalizedQuery)) {
    score += 500;
  }
  const words = slug.split("-");
  for (const token of tokens) {
    if (slug === token) score += 120;
    else if (words.includes(token)) score += 80;
    else if (slug.startsWith(token)) score += 45;
    else if (slug.includes(token)) score += 25;
    else return -1;
  }
  return score - slug.length / 1000;
}

function downloadHeader(entry: IconEntry, kind: "SVG" | "PNG", url: string, extra: string): string {
  return [
    `Icon: ${titleFromSlug(entry.slug)} (${entry.author}/${entry.slug})`,
    `Author: ${entry.author}`,
    `Credit: Icons made by ${entry.author}`,
    `License: CC BY 3.0 (${LICENSE_URL}) — some authors use CC0 (${LICENSE_TEXT_URL})`,
    `Source: ${pageUrl(entry)}`,
    `${kind} URL: ${url}`,
    extra,
  ].join("\n");
}

export async function searchIcons(client: GameIconsClient, options: SearchIconsOptions = {}): Promise<string> {
  const limit = normalizeLimit(options.limit);
  const offset = normalizeOffset(options.offset);
  const rawQuery = (options.query ?? "").trim().toLowerCase();
  if (rawQuery.length > 100) throw new GameIconsError("query must be at most 100 characters.");
  if (!/^[a-z0-9\s-]*$/.test(rawQuery)) {
    throw new GameIconsError("query may only contain letters, numbers, spaces, and hyphens.");
  }
  const rawAuthor = (options.author ?? "").trim().toLowerCase();
  if (rawAuthor !== "" && !/^[a-z0-9-]{1,100}$/.test(rawAuthor)) {
    throw new GameIconsError(`Invalid author "${options.author}". Use an author handle such as lorc.`);
  }
  if (rawQuery === "" && rawAuthor === "") {
    throw new GameIconsError('Provide query or author (for example query "shield" or author "lorc").');
  }
  const entries = await client.loadIndex();
  const authorFilter = rawAuthor === "" ? undefined : rawAuthor;
  if (authorFilter !== undefined && !entries.some((entry) => entry.author === authorFilter)) {
    throw new GameIconsError(`Unknown author "${authorFilter}". Use list_categories to see authors.`);
  }
  const tokens = rawQuery.split(/\s+/).filter((token) => token.length > 0);
  const normalizedQuery = tokens.join(" ");
  const matches: Array<{ entry: IconEntry; score: number }> = [];
  for (const entry of entries) {
    if (authorFilter !== undefined && entry.author !== authorFilter) continue;
    if (tokens.length === 0) {
      matches.push({ entry, score: 0 });
      continue;
    }
    const score = scoreEntry(entry, tokens, normalizedQuery);
    if (score >= 0) matches.push({ entry, score });
  }
  matches.sort(
    (a, b) =>
      b.score - a.score ||
      a.entry.slug.localeCompare(b.entry.slug) ||
      a.entry.author.localeCompare(b.entry.author),
  );
  const total = matches.length;
  const page = matches.slice(offset, offset + limit);
  const header = `Icons: ${total} total (showing ${page.length} from offset ${offset})`;
  if (total === 0) return `${header}\nNo icons matched that search.`;
  const lines = [header];
  page.forEach((row, index) => {
    const entry = row.entry;
    const size = entry.size !== undefined ? ` — ${formatBytes(entry.size)}` : "";
    lines.push(`${offset + index + 1}. ${titleFromSlug(entry.slug)} (${entry.author}/${entry.slug})${size}`);
  });
  lines.push(
    'License: CC BY 3.0. Credit each icon: "Icons made by {author}". Use get_icon for URLs or download_svg / download_png.',
  );
  return lines.join("\n");
}

export async function getIcon(client: GameIconsClient, iconRef: string): Promise<string> {
  const entry = resolveIcon(await client.loadIndex(), iconRef);
  const lines = [
    `Icon: ${titleFromSlug(entry.slug)}`,
    `Slug: ${entry.slug}`,
    `Author: ${entry.author}`,
    `Credit: Icons made by ${entry.author}`,
    `License: CC BY 3.0 (${LICENSE_URL}) — some authors use CC0 (${LICENSE_TEXT_URL})`,
    `Page: ${pageUrl(entry)}`,
    `SVG: ${assetUrl(entry, "svg")}`,
    `PNG: ${assetUrl(entry, "png")}`,
    `Source SVG: ${repoUrl(entry)}`,
  ];
  if (entry.size !== undefined) lines.push(`Repo SVG size: ${formatBytes(entry.size)}`);
  lines.push('Every reuse needs credit: "Icons made by ' + entry.author + '".');
  return lines.join("\n");
}

export async function downloadSvg(client: GameIconsClient, iconRef: string): Promise<string> {
  const entry = resolveIcon(await client.loadIndex(), iconRef);
  let url = assetUrl(entry, "svg");
  let svg: string;
  try {
    svg = await client.fetchText(url, "image/svg+xml, image/*");
  } catch (error) {
    if (!(error instanceof GameIconsError && error.status === 404)) throw error;
    url = `${REPO_SVG_FALLBACK_BASE}/${entry.author}/${entry.slug}.svg`;
    svg = await client.fetchText(url, "image/svg+xml, image/*");
  }
  if (!/<svg[\s>]/i.test(svg)) {
    throw new GameIconsError(`Game-icons did not return SVG data for ${entry.author}/${entry.slug}.`);
  }
  const header = downloadHeader(
    entry,
    "SVG",
    url,
    `File size: ${formatBytes(Buffer.byteLength(svg, "utf8"))}`,
  );
  return `${header}\nSVG:\n${svg.trim()}`;
}

export async function downloadPng(client: GameIconsClient, iconRef: string): Promise<PngDownload> {
  const entry = resolveIcon(await client.loadIndex(), iconRef);
  const url = assetUrl(entry, "png");
  let bytes: Uint8Array;
  try {
    bytes = await client.fetchBytes(url, "image/png");
  } catch (error) {
    if (error instanceof GameIconsError && error.status === 404) {
      throw new GameIconsError(
        `PNG not available on game-icons.net for ${entry.author}/${entry.slug}. Use download_svg instead.`,
        404,
      );
    }
    throw error;
  }
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng =
    bytes.length >= signature.length && signature.every((value, index) => bytes[index] === value);
  if (!isPng) {
    throw new GameIconsError(`Game-icons did not return PNG data for ${entry.author}/${entry.slug}.`);
  }
  const header = downloadHeader(
    entry,
    "PNG",
    url,
    `File size: ${formatBytes(bytes.length)} (${bytes.length} bytes)`,
  );
  return {
    text: `${header}\nPNG data follows in the image content block.`,
    base64: Buffer.from(bytes).toString("base64"),
    url,
  };
}

export async function listCategories(client: GameIconsClient): Promise<string> {
  const html = await client.fetchText(`${SITE_URL}/`, "text/html, */*");
  const tags = Array.from(
    new Set(
      Array.from(html.matchAll(/href="\/tags\/([a-z0-9-]+)\.html"/g), (match) => match[1]).filter(
        (tag): tag is string => tag !== undefined,
      ),
    ),
  ).sort();
  if (tags.length === 0) {
    throw new GameIconsError("Could not find tag categories on game-icons.net; the site layout may have changed.");
  }
  const entries = await client.loadIndex();
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.author, (counts.get(entry.author) ?? 0) + 1);
  }
  const authors = Array.from(counts.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const lines = [`Tag categories on game-icons.net (${tags.length}):`];
  for (const tag of tags) lines.push(`- ${tag}: ${SITE_URL}/tags/${tag}.html`);
  lines.push("", `Icon authors (${authors.length}, from the current GitHub icon index):`);
  for (const [author, count] of authors) {
    lines.push(`- ${author}: ${count} icon${count === 1 ? "" : "s"}`);
  }
  lines.push("", "Use an author handle in search_icons with the author filter. Tag pages open on game-icons.net.");
  return lines.join("\n");
}

export async function buildAttribution(client: GameIconsClient, icons: string[]): Promise<string> {
  if (icons.length === 0) throw new GameIconsError("icons must contain at least one icon reference.");
  if (icons.length > 50) throw new GameIconsError("icons may contain at most 50 icon references.");
  const entries = await client.loadIndex();
  const seen = new Set<string>();
  const grouped = new Map<string, IconEntry[]>();
  for (const ref of icons) {
    const entry = resolveIcon(entries, ref);
    const key = `${entry.author}/${entry.slug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const items = grouped.get(entry.author) ?? [];
    items.push(entry);
    grouped.set(entry.author, items);
  }
  const authors = Array.from(grouped.keys()).sort((a, b) => a.localeCompare(b));
  const lines = ["Attribution text (CC BY 3.0):"];
  for (const author of authors) {
    lines.push(`Icons made by ${author}:`);
    for (const entry of grouped.get(author) ?? []) {
      lines.push(`- ${titleFromSlug(entry.slug)} — ${pageUrl(entry)}`);
    }
  }
  lines.push("", `License: Creative Commons Attribution 3.0 (${LICENSE_URL})`);
  lines.push(`Some authors release icons as CC0; see ${LICENSE_TEXT_URL}.`);
  lines.push("Include this credit near the icons or in your project credits.");
  return lines.join("\n");
}
