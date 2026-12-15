export class HangarError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "HangarError";
    this.status = status;
  }
}

export type HangarSort =
  | "views"
  | "downloads"
  | "newest"
  | "stars"
  | "updated"
  | "recent_downloads"
  | "recent_views"
  | "slug";

export interface HangarClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  minIntervalMs?: number;
  timeoutMs?: number;
  cacheTtlMs?: number;
  baseUrl?: string;
}

const API_BASE = "https://hangar.papermc.io/api/v1";
const USER_AGENT = "hangar-mcp/1.0.0 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MIN_INTERVAL_MS = 300;
const DEFAULT_CACHE_TTL_MS = 300_000;
const RETRY_DELAY_MS = 1_000;

type Obj = Record<string, unknown>;
type QueryValue = string | number | boolean | undefined;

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
  return text(body.message) ?? text(body.detail) ?? text(body.title);
}

function errorMessage(status: number, message: string | undefined): string {
  const detail = message?.replace(/\.+$/, "");
  if (status === 400) return `Hangar rejected the request (HTTP 400): ${detail ?? "Bad request"}.`;
  if (status === 404) return `Hangar resource not found (HTTP 404): ${detail ?? "Not found"}.`;
  if (status === 429) {
    return "Hangar rate limit reached (HTTP 429). Wait before retrying; Hangar allows about 20 requests per 5 seconds.";
  }
  if (status >= 500) return `Hangar server error (HTTP ${status}). Try again later.`;
  return `Hangar returned HTTP ${status}${detail ? `: ${detail}` : ""}.`;
}

export class HangarClient {
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly minIntervalMs: number;
  private readonly timeoutMs: number;
  private readonly cacheTtlMs: number;
  private readonly baseUrl: string;
  private readonly cache = new Map<string, { expiresAt: number; data: unknown }>();
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private gate: Promise<void> = Promise.resolve();

  constructor(options: HangarClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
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
        const data = await this.fetchOnce(path, qs);
        this.cache.set(key, { expiresAt: this.now() + this.cacheTtlMs, data });
        return data;
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof HangarError &&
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

  private async fetchOnce(path: string, qs: string): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(`${this.baseUrl}${path}${qs ? `?${qs}` : ""}`, {
        method: "GET",
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: controller.signal,
      });
      const bodyText = await response.text();
      let payload: unknown;
      try {
        payload = JSON.parse(bodyText);
      } catch {
        payload = undefined;
      }
      if (!response.ok) {
        throw new HangarError(errorMessage(response.status, parseErrorMessage(payload)), response.status);
      }
      if (payload === undefined) {
        throw new HangarError("Hangar returned a response that was not valid JSON.");
      }
      return payload;
    } catch (error) {
      if (error instanceof HangarError) throw error;
      if (controller.signal.aborted) {
        const seconds = this.timeoutMs >= 1000 ? `${Math.round(this.timeoutMs / 1000)}s` : `${this.timeoutMs}ms`;
        throw new HangarError(`Hangar request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new HangarError(`Could not reach Hangar: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

interface ProjectRef {
  label: string;
  basePath: string;
}

interface ProjectInfo {
  id?: string;
  name?: string;
  owner?: string;
  slug?: string;
  category?: string;
  description?: string;
  lastUpdated?: string;
  visibility?: string;
  downloads?: number;
  recentDownloads?: number;
  views?: number;
  stars?: number;
  watchers?: number;
  platforms: string[];
}

interface SearchOptions {
  query?: string;
  platform?: string;
  category?: string;
  sort?: HangarSort;
  limit?: number;
  offset?: number;
}

interface VersionOptions {
  channel?: string;
  platform?: string;
  platformVersion?: string;
  limit?: number;
  offset?: number;
}

const SEGMENT_RE = /^[A-Za-z0-9._-]{1,100}$/;

function parseProjectRef(project: string): ProjectRef {
  const value = project.trim();
  if (value === "") {
    throw new HangarError('project is required (for example "WorldEdit" or "EngineHub/WorldEdit").');
  }
  const parts = value.split("/");
  if (parts.length === 2) {
    const owner = parts[0] ?? "";
    const slug = parts[1] ?? "";
    if (!SEGMENT_RE.test(owner) || !SEGMENT_RE.test(slug)) {
      throw new HangarError(`Invalid project "${project}". Use a slug, numeric ID, or "owner/slug".`);
    }
    return {
      label: `${owner}/${slug}`,
      basePath: `/projects/${encodeURIComponent(owner)}/${encodeURIComponent(slug)}`,
    };
  }
  if (parts.length === 1 && SEGMENT_RE.test(value)) {
    return { label: value, basePath: `/projects/${encodeURIComponent(value)}` };
  }
  throw new HangarError(`Invalid project "${project}". Use a slug, numeric ID, or "owner/slug".`);
}

function normalizeVersion(value: string | number): string {
  const version = String(value).trim();
  if (version === "" || version.length > 100 || version.includes("/") || version.includes("?")) {
    throw new HangarError("version must be a version name or numeric ID without slashes.");
  }
  return version;
}

function normalizePlatform(value: string): string {
  const platform = value.trim().toUpperCase();
  if (!/^[A-Z0-9_]{2,20}$/.test(platform)) {
    throw new HangarError(`Invalid platform "${value}". Use a code such as PAPER, VELOCITY, or WATERFALL.`);
  }
  return platform;
}

function normalizeLimit(value: number | undefined): number {
  if (value === undefined) return 10;
  if (!Number.isInteger(value) || value < 1 || value > 25) {
    throw new HangarError("limit must be an integer from 1 to 25.");
  }
  return value;
}

function normalizeOffset(value: number | undefined): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0) {
    throw new HangarError("offset must be a non-negative integer.");
  }
  return value;
}

function optionalText(value: string | undefined, name: string, maxLength = 100): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  if (trimmed.length > maxLength) {
    throw new HangarError(`${name} must be at most ${maxLength} characters.`);
  }
  return trimmed;
}

function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return "unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function clip(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max)}... (truncated)`;
}

function joinPreview(items: string[], max = 12): string {
  if (items.length === 0) return "none";
  if (items.length <= max) return items.join(", ");
  return `${items.slice(0, max).join(", ")} (+${items.length - max} more)`;
}

function stringList(value: unknown): string[] {
  return list(value)
    .map((item) => text(item))
    .filter((item): item is string => item !== undefined);
}

function extractProject(raw: unknown): ProjectInfo {
  const project = obj(raw);
  const namespace = obj(project.namespace);
  const stats = obj(project.stats);
  return {
    id: text(project.id),
    name: text(project.name),
    owner: text(namespace.owner),
    slug: text(namespace.slug),
    category: text(project.category),
    description: text(project.description),
    lastUpdated: text(project.lastUpdated),
    visibility: text(project.visibility),
    downloads: toNum(stats.downloads),
    recentDownloads: toNum(stats.recentDownloads),
    views: toNum(stats.views),
    stars: toNum(stats.stars),
    watchers: toNum(stats.watchers),
    platforms: Object.keys(obj(project.supportedPlatforms)),
  };
}

function extractLinks(raw: unknown): string[] {
  const links: string[] = [];
  for (const rawGroup of list(obj(obj(raw).settings).links)) {
    const group = obj(rawGroup);
    for (const rawLink of list(group.links)) {
      const link = obj(rawLink);
      const name = text(link.name) ?? "Link";
      const url = text(link.url);
      if (url !== undefined) links.push(`${name}: ${url}`);
    }
  }
  return links;
}

export async function searchPlugins(client: HangarClient, options: SearchOptions = {}): Promise<string> {
  const limit = normalizeLimit(options.limit);
  const offset = normalizeOffset(options.offset);
  const query = optionalText(options.query, "query");
  const category = optionalText(options.category, "category");
  const platform = options.platform === undefined ? undefined : normalizePlatform(options.platform);
  const payload = obj(
    await client.request("/projects", {
      query,
      category,
      platform,
      sort: options.sort,
      limit,
      offset,
    }),
  );
  const rows = list(payload.result);
  const pagination = obj(payload.pagination);
  const total = toNum(pagination.count) ?? rows.length;
  const header = `Projects: ${total} total (showing ${rows.length} from offset ${offset})`;
  if (rows.length === 0) {
    return `${header}\nNo projects matched${query ? ` "${query}"` : ""}.`;
  }
  const lines = [header];
  rows.forEach((raw, index) => {
    const info = extractProject(raw);
    const badge = `${info.owner && info.slug ? `${info.owner}/${info.slug}` : info.slug ?? "unknown"}${info.id ? `, id ${info.id}` : ""}`;
    lines.push(`${index + 1}. ${info.name ?? "Unknown"} (${badge})`);
    const meta: string[] = [];
    if (info.category !== undefined) meta.push(`category ${info.category}`);
    if (info.downloads !== undefined) meta.push(`downloads ${info.downloads}`);
    if (info.stars !== undefined) meta.push(`stars ${info.stars}`);
    if (info.platforms.length > 0) meta.push(`platforms ${info.platforms.join("/")}`);
    if (meta.length > 0) lines.push(`   ${meta.join(" | ")}`);
    if (info.lastUpdated !== undefined) lines.push(`   Updated: ${info.lastUpdated}`);
    if (info.description !== undefined) lines.push(`   ${clip(info.description, 300)}`);
  });
  return lines.join("\n");
}

export async function getPlugin(client: HangarClient, project: string): Promise<string> {
  const ref = parseProjectRef(project);
  const raw = obj(await client.request(ref.basePath));
  const info = extractProject(raw);
  if (info.name === undefined && info.id === undefined) {
    throw new HangarError("Hangar returned an empty project response.");
  }
  const lines = [
    `Project: ${info.name ?? "Unknown"}`,
    `Namespace: ${info.owner && info.slug ? `${info.owner}/${info.slug}` : ref.label}`,
    `ID: ${info.id ?? "unknown"}`,
  ];
  if (info.category !== undefined) lines.push(`Category: ${info.category}`);
  if (info.visibility !== undefined) lines.push(`Visibility: ${info.visibility}`);
  if (info.description !== undefined) lines.push(`Description: ${clip(info.description, 2000)}`);
  if (info.lastUpdated !== undefined) lines.push(`Updated: ${info.lastUpdated}`);
  const stats: string[] = [];
  if (info.downloads !== undefined) stats.push(`downloads ${info.downloads}`);
  if (info.recentDownloads !== undefined) stats.push(`recent downloads ${info.recentDownloads}`);
  if (info.views !== undefined) stats.push(`views ${info.views}`);
  if (info.stars !== undefined) stats.push(`stars ${info.stars}`);
  if (info.watchers !== undefined) stats.push(`watchers ${info.watchers}`);
  if (stats.length > 0) lines.push(`Stats: ${stats.join(", ")}`);
  if (info.platforms.length > 0) lines.push(`Platforms: ${info.platforms.join(", ")}`);

  const settings = obj(raw.settings);
  const licenseData = obj(settings.license);
  const licenseName = text(licenseData.name);
  const licenseType = text(licenseData.type);
  const licenseUrl = text(licenseData.url);
  if (licenseName !== undefined || licenseType !== undefined) {
    lines.push(
      `License: ${licenseName ?? "Unknown"}${licenseType !== undefined ? ` (${licenseType})` : ""}${licenseUrl !== undefined ? ` — ${licenseUrl}` : ""}`,
    );
  }
  const keywords = stringList(settings.keywords);
  if (keywords.length > 0) lines.push(`Keywords: ${keywords.join(", ")}`);
  const links = extractLinks(raw);
  if (links.length > 0) {
    lines.push("Links:");
    for (const link of links) lines.push(`  - ${link}`);
  }
  const supported = obj(raw.supportedPlatforms);
  const platformKeys = Object.keys(supported);
  if (platformKeys.length > 0) {
    lines.push("Supported platform versions:");
    for (const key of platformKeys) {
      lines.push(`  - ${key}: ${joinPreview(stringList(supported[key]), 15)}`);
    }
  }
  return lines.join("\n");
}

export async function listVersions(
  client: HangarClient,
  project: string,
  options: VersionOptions = {},
): Promise<string> {
  const ref = parseProjectRef(project);
  const limit = normalizeLimit(options.limit);
  const offset = normalizeOffset(options.offset);
  const channel = optionalText(options.channel, "channel");
  const platform = options.platform === undefined ? undefined : normalizePlatform(options.platform);
  const platformVersion = optionalText(options.platformVersion, "platform_version", 50);
  const payload = obj(
    await client.request(`${ref.basePath}/versions`, {
      channel,
      platform,
      platformVersion,
      limit,
      offset,
      includeHiddenChannels: false,
    }),
  );
  const rows = list(payload.result);
  const pagination = obj(payload.pagination);
  const total = toNum(pagination.count) ?? rows.length;
  const header = `Versions: ${total} total (showing ${rows.length} from offset ${offset})`;
  if (rows.length === 0) return `${header}\nNo versions matched those filters.`;
  const lines = [header];
  rows.forEach((raw, index) => {
    const version = obj(raw);
    const channelData = obj(version.channel);
    const channelName = text(channelData.name);
    const details: string[] = [];
    if (channelName !== undefined) details.push(`channel ${channelName}`);
    const author = text(version.author);
    if (author !== undefined) details.push(`author ${author}`);
    const created = text(version.createdAt);
    if (created !== undefined) details.push(`created ${created}`);
    const review = text(version.reviewState);
    if (review !== undefined) details.push(`review ${review}`);
    const pinned = text(version.pinnedStatus);
    if (pinned !== undefined) details.push(`pinned ${pinned}`);
    lines.push(`${index + 1}. ${text(version.name) ?? "Unknown"} (id ${text(version.id) ?? "unknown"})`);
    if (details.length > 0) lines.push(`   ${details.join(" | ")}`);
    const downloads = obj(version.downloads);
    const platforms = Object.keys(downloads);
    const fileBits: string[] = [];
    for (const key of platforms) {
      const download = obj(downloads[key]);
      const file = obj(download.fileInfo);
      const fileName = text(file.name);
      const size = toNum(file.sizeBytes);
      fileBits.push(`${key}${fileName ? ` (${fileName}${size !== undefined ? `, ${formatBytes(size)}` : ""})` : ""}`);
    }
    lines.push(`   Downloads: ${fileBits.length > 0 ? fileBits.join(", ") : "none"}`);
  });
  return lines.join("\n");
}

export async function getVersion(
  client: HangarClient,
  project: string,
  version: string | number,
): Promise<string> {
  const ref = parseProjectRef(project);
  const versionValue = normalizeVersion(version);
  const data = obj(
    await client.request(`${ref.basePath}/versions/${encodeURIComponent(versionValue)}`),
  );
  const name = text(data.name) ?? versionValue;
  const lines = [
    `Version: ${name}`,
    `ID: ${text(data.id) ?? "unknown"}`,
    `Project ID: ${text(data.projectId) ?? "unknown"}`,
  ];
  const author = text(data.author);
  if (author !== undefined) lines.push(`Author: ${author}`);
  const visibility = text(data.visibility);
  if (visibility !== undefined) lines.push(`Visibility: ${visibility}`);
  const channel = obj(data.channel);
  const channelName = text(channel.name);
  if (channelName !== undefined) {
    const flags = stringList(channel.flags);
    const color = text(channel.color);
    lines.push(
      `Channel: ${channelName}${flags.length > 0 ? ` (${flags.join(", ")})` : ""}${color !== undefined ? ` | color ${color}` : ""}`,
    );
  }
  const created = text(data.createdAt);
  if (created !== undefined) lines.push(`Created: ${created}`);
  const stateBits: string[] = [];
  const review = text(data.reviewState);
  if (review !== undefined) stateBits.push(`review ${review}`);
  const pinned = text(data.pinnedStatus);
  if (pinned !== undefined) stateBits.push(`pinned ${pinned}`);
  if (stateBits.length > 0) lines.push(`State: ${stateBits.join(", ")}`);
  const totalDownloads = toNum(obj(data.stats).totalDownloads);
  if (totalDownloads !== undefined) lines.push(`Total downloads: ${totalDownloads}`);

  const formattedDeps = obj(data.platformDependenciesFormatted);
  const rawDeps = obj(data.platformDependencies);
  const deps = Object.keys(formattedDeps).length > 0 ? formattedDeps : rawDeps;
  const depKeys = Object.keys(deps);
  if (depKeys.length > 0) {
    lines.push("Platform dependencies:");
    for (const key of depKeys) {
      lines.push(`  - ${key}: ${joinPreview(stringList(deps[key]), 20)}`);
    }
  }
  const pluginDeps = obj(data.pluginDependencies);
  const pluginDepKeys = Object.keys(pluginDeps);
  if (pluginDepKeys.length > 0) {
    lines.push(
      `Plugin dependencies: ${pluginDepKeys.map((key) => `${key} (${list(pluginDeps[key]).length})`).join(", ")}`,
    );
  } else {
    lines.push("Plugin dependencies: none");
  }

  const downloads = obj(data.downloads);
  const downloadKeys = Object.keys(downloads);
  if (downloadKeys.length > 0) {
    lines.push("Downloads:");
    for (const key of downloadKeys) {
      const download = obj(downloads[key]);
      const file = obj(download.fileInfo);
      const parts: string[] = [];
      const fileName = text(file.name);
      if (fileName !== undefined) parts.push(fileName);
      const size = toNum(file.sizeBytes);
      if (size !== undefined) parts.push(formatBytes(size));
      const hash = text(file.sha256Hash);
      if (hash !== undefined) parts.push(`sha256 ${hash}`);
      const url = text(download.externalUrl) ?? text(download.downloadUrl);
      if (url !== undefined) parts.push(url);
      lines.push(`  - ${key}: ${parts.join(" | ")}`);
    }
  } else {
    lines.push("Downloads: none");
  }
  const description = text(data.description);
  if (description !== undefined) {
    lines.push("Description:", clip(description, 3000));
  }
  return lines.join("\n");
}

export async function listChannels(client: HangarClient, project: string): Promise<string> {
  const ref = parseProjectRef(project);
  const seen = new Map<string, { description?: string; color?: string; flags: string[]; count: number }>();
  let total: number | undefined;
  let fetched = 0;
  for (let page = 0; page < 4; page++) {
    const offset = page * 25;
    const payload = obj(
      await client.request(`${ref.basePath}/versions`, {
        limit: 25,
        offset,
        includeHiddenChannels: false,
      }),
    );
    const rows = list(payload.result);
    if (page === 0) total = toNum(obj(payload.pagination).count);
    if (rows.length === 0) break;
    fetched += rows.length;
    for (const raw of rows) {
      const channel = obj(obj(raw).channel);
      const name = text(channel.name);
      if (name === undefined) continue;
      const existing = seen.get(name);
      if (existing !== undefined) {
        existing.count += 1;
        continue;
      }
      seen.set(name, {
        description: text(channel.description),
        color: text(channel.color),
        flags: stringList(channel.flags),
        count: 1,
      });
    }
    if (rows.length < 25) break;
    if (total !== undefined && offset + rows.length >= total) break;
  }
  const projectLine = `Channels for ${ref.label} (${seen.size} seen in ${fetched} recent versions${total !== undefined ? `; project has ${total} versions` : ""}):`;
  const lines = [projectLine];
  if (seen.size === 0) lines.push("No channels found in public versions.");
  for (const [name, info] of seen) {
    const bits = [`${info.count} version${info.count === 1 ? "" : "s"}`];
    if (info.flags.length > 0) bits.push(`flags ${info.flags.join(", ")}`);
    if (info.color !== undefined) bits.push(`color ${info.color}`);
    lines.push(`- ${name}: ${bits.join(" | ")}`);
    if (info.description !== undefined) lines.push(`  ${info.description}`);
  }
  lines.push("Note: Hangar API v1 has no separate channels endpoint; channels come from public versions.");
  return lines.join("\n");
}

export async function getDownloadUrl(
  client: HangarClient,
  project: string,
  version: string | number,
  platform: string,
): Promise<string> {
  const ref = parseProjectRef(project);
  const versionValue = normalizeVersion(version);
  const platformValue = normalizePlatform(platform);
  const data = obj(
    await client.request(`${ref.basePath}/versions/${encodeURIComponent(versionValue)}`),
  );
  const name = text(data.name) ?? versionValue;
  const downloads = obj(data.downloads);
  const available = Object.keys(downloads);
  const matchKey = available.find((key) => key.toUpperCase() === platformValue);
  if (matchKey === undefined) {
    if (available.length === 0) {
      throw new HangarError(`No downloadable files are listed for ${ref.label} ${name}.`);
    }
    throw new HangarError(
      `Platform "${platformValue}" is not available for ${ref.label} ${name}. Available platforms: ${available.join(", ")}.`,
    );
  }
  const download = obj(downloads[matchKey]);
  const file = obj(download.fileInfo);
  const lines = [`Download: ${ref.label} ${name} for ${matchKey}`];
  const fileName = text(file.name);
  if (fileName !== undefined) lines.push(`File: ${fileName}`);
  const size = toNum(file.sizeBytes);
  if (size !== undefined) lines.push(`Size: ${formatBytes(size)} (${size} bytes)`);
  const hash = text(file.sha256Hash);
  if (hash !== undefined) lines.push(`SHA-256: ${hash}`);
  const url = text(download.downloadUrl);
  if (url !== undefined) lines.push(`URL: ${url}`);
  const external = text(download.externalUrl);
  if (external !== undefined) lines.push(`External URL: ${external}`);
  if (url === undefined && external === undefined) {
    const fallback = `${API_BASE}${ref.basePath}/versions/${encodeURIComponent(name)}/${encodeURIComponent(matchKey)}/download`;
    lines.push(`URL: ${fallback}`);
  }
  lines.push("This tool returns the link and metadata only; it does not download the file.");
  return lines.join("\n");
}
