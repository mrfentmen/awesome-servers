export class HearthstoneError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "HearthstoneError";
    this.status = status;
  }
}

export interface HearthstoneClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  defaultCacheTtlMs?: number;
  baseUrl?: string;
}

export interface Card {
  id: string;
  dbfId?: number;
  name: string;
  text?: string;
  collectionText?: string;
  flavor?: string;
  type: string;
  rarity?: string;
  set: string;
  cardClass?: string;
  classes: string[];
  cost?: number;
  attack?: number;
  health?: number;
  armor?: number;
  durability?: number;
  overload?: number;
  spellSchool?: string;
  race?: string;
  mechanics: string[];
  referencedTags: string[];
  artist?: string;
  elite?: boolean;
  questReward?: boolean;
  runeCost?: number;
  howToEarn?: string;
}

export interface SearchCardsOptions {
  query?: string;
  text?: string;
  cardClass?: string;
  set?: string;
  rarity?: string;
  type?: string;
  mechanic?: string;
  limit?: number;
  offset?: number;
}

export interface GetCardOptions {
  nameOrId: string;
}

export interface GetCardsByClassOptions {
  cardClass: string;
  limit?: number;
  offset?: number;
}

export interface GetCardsBySetOptions {
  set: string;
  cardClass?: string;
  limit?: number;
  offset?: number;
}

const DATA_URL = "https://api.hearthstonejson.com/v1/latest/enUS/cards.collectible.json";
const USER_AGENT = "hearthstone-mcp/1.0.0 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_CACHE_TTL_MS = 3_600_000;
const RETRY_DELAY_MS = 1_500;
const MAX_LIMIT = 500;
const CONTROL_RE = /[\u0000-\u001f]/;

type Obj = Record<string, unknown>;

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

function num(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
}

function strList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => text(item)).filter((item): item is string => item !== undefined);
}

function cleanText(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length === 0 || cleaned.length > 100) {
    throw new HearthstoneError(`${label} must be 1 to 100 characters.`);
  }
  if (CONTROL_RE.test(cleaned)) throw new HearthstoneError(`${label} must not contain control characters.`);
  return cleaned;
}

function normalizeLimit(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1 || value > MAX_LIMIT) {
    throw new HearthstoneError(`limit must be an integer from 1 to ${MAX_LIMIT}.`);
  }
  return value;
}

function normalizeOffset(value: number | undefined): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0) throw new HearthstoneError("offset must be a non-negative integer.");
  return value;
}

function normalizeCard(value: unknown): Card | undefined {
  const raw = obj(value);
  const id = text(raw.id);
  const name = text(raw.name);
  if (id === undefined || name === undefined) return undefined;
  const classes = strList(raw.classes);
  const cardClass = text(raw.cardClass);
  const card: Card = {
    id,
    name,
    type: text(raw.type) ?? "UNKNOWN",
    set: text(raw.set) ?? "UNKNOWN",
    classes,
    mechanics: strList(raw.mechanics),
    referencedTags: strList(raw.referencedTags),
  };
  if (cardClass !== undefined) card.cardClass = cardClass;
  const optionalStrings = [
    ["text", raw.text],
    ["collectionText", raw.collectionText],
    ["flavor", raw.flavor],
    ["rarity", raw.rarity],
    ["spellSchool", raw.spellSchool],
    ["race", raw.race],
    ["artist", raw.artist],
    ["howToEarn", raw.howToEarn],
  ] as const;
  for (const [key, value] of optionalStrings) {
    const shown = text(value);
    if (shown !== undefined) card[key] = shown;
  }
  const dbfId = num(raw.dbfId);
  if (dbfId !== undefined) card.dbfId = dbfId;
  const optionalNumbers = [
    ["cost", raw.cost],
    ["attack", raw.attack],
    ["health", raw.health],
    ["armor", raw.armor],
    ["durability", raw.durability],
    ["overload", raw.overload],
    ["runeCost", raw.runeCost],
  ] as const;
  for (const [key, value] of optionalNumbers) {
    const shown = num(value);
    if (shown !== undefined) card[key] = shown;
  }
  if (raw.elite === true) card.elite = true;
  if (raw.questReward === true) card.questReward = true;
  return card;
}

function friendlyHttpError(status: number): string {
  if (status === 404) return "HearthstoneJSON dataset not found (HTTP 404).";
  if (status === 429) return "HearthstoneJSON rate limit reached (HTTP 429). Wait and retry.";
  if (status >= 500) return `HearthstoneJSON dataset server error (HTTP ${status}). Try again later.`;
  return `HearthstoneJSON returned HTTP ${status}.`;
}

export class HearthstoneClient {
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly timeoutMs: number;
  private readonly defaultCacheTtlMs: number;
  private readonly baseUrl: string;
  private cardsCache?: { expiresAt: number; cards: Card[] };
  private inflight?: Promise<Card[]>;

  constructor(options: HearthstoneClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.defaultCacheTtlMs = options.defaultCacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.baseUrl = options.baseUrl ?? DATA_URL;
  }

  getCards(): Promise<Card[]> {
    if (this.cardsCache !== undefined && this.now() < this.cardsCache.expiresAt) {
      return Promise.resolve(this.cardsCache.cards);
    }
    if (this.inflight !== undefined) return this.inflight;
    this.inflight = this.loadCards().finally(() => {
      this.inflight = undefined;
    });
    return this.inflight;
  }

  private async loadCards(): Promise<Card[]> {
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
          throw new HearthstoneError(friendlyHttpError(response.status), response.status);
        }
        if (payload === undefined) {
          throw new HearthstoneError("HearthstoneJSON returned a response that was not valid JSON.");
        }
        if (!Array.isArray(payload)) {
          throw new HearthstoneError("HearthstoneJSON returned an unexpected dataset format.");
        }
        const cards = payload
          .map((item) => normalizeCard(item))
          .filter((item): item is Card => item !== undefined);
        if (cards.length === 0) throw new HearthstoneError("HearthstoneJSON returned an empty dataset.");
        this.cardsCache = { expiresAt: this.now() + this.defaultCacheTtlMs, cards };
        return cards;
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof HearthstoneError &&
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
        throw new HearthstoneError(`HearthstoneJSON request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new HearthstoneError(`Could not reach HearthstoneJSON: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

function cardClasses(card: Card): string[] {
  if (card.classes.length > 0) return card.classes;
  if (card.cardClass !== undefined) return [card.cardClass];
  return [];
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function cardStats(card: Card): string | undefined {
  if (card.attack !== undefined && card.health !== undefined) return `${card.attack}/${card.health}`;
  if (card.attack !== undefined && card.durability !== undefined) return `${card.attack}/${card.durability}`;
  if (card.durability !== undefined) return `durability ${card.durability}`;
  return undefined;
}

function formatCardLine(card: Card): string {
  const parts: string[] = [`${card.name} (cost ${card.cost ?? "?"})`];
  const stats = cardStats(card);
  if (stats !== undefined) parts.push(stats);
  parts.push(card.type);
  const classes = cardClasses(card);
  parts.push(classes.length > 0 ? classes.join("/") : "no class");
  parts.push(card.set);
  if (card.rarity !== undefined) parts.push(card.rarity);
  parts.push(`id ${card.id}`);
  const text = card.text ?? card.collectionText;
  if (text !== undefined) parts.push(oneLine(text));
  return parts.join(" | ");
}

function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

function distinctValues(cards: Card[], pick: (card: Card) => string[]): string[] {
  const values = new Set<string>();
  for (const card of cards) for (const value of pick(card)) values.add(value);
  return [...values].sort((a, b) => a.localeCompare(b));
}

function resolveValue(value: string, allowed: string[], label: string, hint: string): string {
  const cleaned = value.trim().toLowerCase();
  const found = allowed.find((item) => item.toLowerCase() === cleaned);
  if (found === undefined) throw new HearthstoneError(`Unknown ${label} "${value.trim()}". ${hint}`);
  return found;
}

function cardListOutput(title: string, cards: Card[], limit: number, offset: number, emptyText: string): string {
  const shown = cards.slice(offset, offset + limit);
  const remaining = Math.max(0, cards.length - offset - shown.length);
  const header = `${title}: ${cards.length} total (showing ${shown.length}, limit ${limit}, offset ${offset})`;
  if (shown.length === 0) return `${header}\n${emptyText}`;
  const lines = shown.map((card, index) => `${index + 1}. ${formatCardLine(card)}`);
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return [header, ...lines].join("\n");
}

export async function searchCards(client: HearthstoneClient, options: SearchCardsOptions = {}): Promise<string> {
  let query: string | undefined;
  if (options.query !== undefined) query = cleanText(options.query, "query");
  let textQuery: string | undefined;
  if (options.text !== undefined) textQuery = cleanText(options.text, "text");
  for (const [label, value] of [
    ["cardClass", options.cardClass],
    ["set", options.set],
    ["rarity", options.rarity],
    ["type", options.type],
    ["mechanic", options.mechanic],
  ] as const) {
    if (value !== undefined) cleanText(value, label);
  }
  const limit = normalizeLimit(options.limit, 25);
  const offset = normalizeOffset(options.offset);
  const cards = await client.getCards();
  let cardClass: string | undefined;
  if (options.cardClass !== undefined) {
    const allowed = distinctValues(cards, cardClasses);
    cardClass = resolveValue(options.cardClass, allowed, "class", "Use list_classes to see valid classes.");
  }
  let set: string | undefined;
  if (options.set !== undefined) {
    const allowed = distinctValues(cards, (card) => [card.set]);
    set = resolveValue(options.set, allowed, "set", "Use list_sets to see valid sets.");
  }
  let rarity: string | undefined;
  if (options.rarity !== undefined) {
    const allowed = distinctValues(cards, (card) => (card.rarity !== undefined ? [card.rarity] : []));
    rarity = resolveValue(options.rarity, allowed, "rarity", "Valid rarities: COMMON, RARE, EPIC, LEGENDARY, FREE.");
  }
  let type: string | undefined;
  if (options.type !== undefined) {
    const allowed = distinctValues(cards, (card) => [card.type]);
    type = resolveValue(options.type, allowed, "type", "Valid types: MINION, SPELL, WEAPON, HERO, LOCATION.");
  }
  let mechanic: string | undefined;
  if (options.mechanic !== undefined) {
    const allowed = distinctValues(cards, (card) => card.mechanics);
    mechanic = resolveValue(options.mechanic, allowed, "mechanic", "Use list_keywords to see valid mechanics.");
  }
  const needle = query?.toLowerCase();
  const textNeedle = textQuery?.toLowerCase();
  const filtered = sortCards(
    cards.filter((card) => {
      if (needle !== undefined && !card.name.toLowerCase().includes(needle)) return false;
      if (textNeedle !== undefined) {
        const body = `${card.text ?? ""} ${card.collectionText ?? ""}`.toLowerCase();
        if (!body.includes(textNeedle)) return false;
      }
      if (cardClass !== undefined && !cardClasses(card).includes(cardClass)) return false;
      if (set !== undefined && card.set !== set) return false;
      if (rarity !== undefined && card.rarity !== rarity) return false;
      if (type !== undefined && card.type !== type) return false;
      if (mechanic !== undefined && !card.mechanics.includes(mechanic)) return false;
      return true;
    }),
  );
  const bits: string[] = [];
  if (query !== undefined) bits.push(`query "${query}"`);
  if (textQuery !== undefined) bits.push(`text "${textQuery}"`);
  if (cardClass !== undefined) bits.push(`class ${cardClass}`);
  if (set !== undefined) bits.push(`set ${set}`);
  if (rarity !== undefined) bits.push(`rarity ${rarity}`);
  if (type !== undefined) bits.push(`type ${type}`);
  if (mechanic !== undefined) bits.push(`mechanic ${mechanic}`);
  const shown = filtered.slice(offset, offset + limit);
  const remaining = Math.max(0, filtered.length - offset - shown.length);
  const header = `Cards: ${filtered.length} total (showing ${shown.length}, limit ${limit}, offset ${offset}${bits.length > 0 ? `, ${bits.join(", ")}` : ""})`;
  if (shown.length === 0) return `${header}\nNo cards matched.`;
  const lines = shown.map((card, index) => `${index + 1}. ${formatCardLine(card)}`);
  if (remaining > 0) lines.push(`... ${remaining} more. Raise limit or add offset.`);
  return [header, ...lines].join("\n");
}

function cardDetails(card: Card): string {
  const lines: string[] = [`Card: ${card.name}`, `ID: ${card.id}`];
  const classes = cardClasses(card);
  lines.push(
    `Class: ${classes.length > 0 ? classes.join(" / ") : "none"} | Type: ${card.type} | Set: ${card.set}${
      card.rarity !== undefined ? ` | Rarity: ${card.rarity}` : ""
    }`,
  );
  const costBits: string[] = [];
  if (card.cost !== undefined) costBits.push(`Cost: ${card.cost}`);
  if (card.overload !== undefined) costBits.push(`Overload: ${card.overload}`);
  if (card.runeCost !== undefined) costBits.push(`Rune cost: ${card.runeCost}`);
  if (card.spellSchool !== undefined) costBits.push(`Spell school: ${card.spellSchool}`);
  if (costBits.length > 0) lines.push(costBits.join(" | "));
  const stats: string[] = [];
  if (card.attack !== undefined) stats.push(`Attack: ${card.attack}`);
  if (card.health !== undefined) stats.push(`Health: ${card.health}`);
  if (card.armor !== undefined) stats.push(`Armor: ${card.armor}`);
  if (card.durability !== undefined) stats.push(`Durability: ${card.durability}`);
  if (card.race !== undefined) stats.push(`Race: ${card.race}`);
  if (stats.length > 0) lines.push(stats.join(" | "));
  const body = card.text ?? card.collectionText;
  if (body !== undefined) lines.push(`Text: ${oneLine(body)}`);
  if (card.flavor !== undefined) lines.push(`Flavor: ${oneLine(card.flavor)}`);
  if (card.mechanics.length > 0) lines.push(`Mechanics: ${card.mechanics.join(", ")}`);
  if (card.referencedTags.length > 0) lines.push(`Referenced tags: ${card.referencedTags.join(", ")}`);
  const flags: string[] = [];
  if (card.elite === true) flags.push("Elite");
  if (card.questReward === true) flags.push("Quest reward");
  if (flags.length > 0) lines.push(`Flags: ${flags.join(" | ")}`);
  if (card.artist !== undefined) lines.push(`Artist: ${card.artist}`);
  if (card.howToEarn !== undefined) lines.push(`How to earn: ${oneLine(card.howToEarn)}`);
  if (card.dbfId !== undefined) lines.push(`dbfId: ${card.dbfId}`);
  return lines.join("\n");
}

function formatCandidates(title: string, cards: Card[], hint: string): string {
  const lines = cards.slice(0, 10).map((card, index) => `${index + 1}. ${formatCardLine(card)}`);
  if (cards.length > 10) lines.push(`... ${cards.length - 10} more.`);
  return [title, ...lines, hint].join("\n");
}

export async function getCard(client: HearthstoneClient, options: GetCardOptions): Promise<string> {
  const query = cleanText(options.nameOrId, "nameOrId");
  const cards = await client.getCards();
  const needle = query.toLowerCase();
  const byId = cards.find((card) => card.id.toLowerCase() === needle);
  if (byId !== undefined) return cardDetails(byId);
  const named = sortCards(cards.filter((card) => card.name.toLowerCase() === needle));
  if (named.length === 1) return cardDetails(named[0]);
  if (named.length > 1) {
    return formatCandidates(
      `Cards named "${named[0].name}": ${named.length}`,
      named,
      "Use the card ID for a specific printing.",
    );
  }
  const partial = sortCards(
    cards.filter((card) => card.name.toLowerCase().includes(needle) || card.id.toLowerCase().includes(needle)),
  );
  if (partial.length === 1) return cardDetails(partial[0]);
  if (partial.length > 1) {
    return formatCandidates(`Cards matching "${query}": ${partial.length}`, partial, "Use a more exact name or card ID.");
  }
  return `No card found matching "${query}".`;
}

function cardsLabel(count: number): string {
  return `${count} card${count === 1 ? "" : "s"}`;
}

export async function listSets(client: HearthstoneClient): Promise<string> {
  const cards = await client.getCards();
  const counts = new Map<string, number>();
  for (const card of cards) counts.set(card.set, (counts.get(card.set) ?? 0) + 1);
  const names = [...counts.keys()].sort((a, b) => a.localeCompare(b));
  const lines = names.map((name, index) => `${index + 1}. ${name} — ${cardsLabel(counts.get(name) ?? 0)}`);
  return [`Sets: ${names.length}`, ...lines].join("\n");
}

export async function listClasses(client: HearthstoneClient): Promise<string> {
  const cards = await client.getCards();
  const counts = new Map<string, number>();
  for (const card of cards) {
    for (const value of cardClasses(card)) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const names = [...counts.keys()].sort((a, b) => a.localeCompare(b));
  const lines = names.map((name, index) => `${index + 1}. ${name} — ${cardsLabel(counts.get(name) ?? 0)}`);
  return [`Classes: ${names.length}`, ...lines].join("\n");
}

export async function listKeywords(client: HearthstoneClient): Promise<string> {
  const cards = await client.getCards();
  const counts = new Map<string, number>();
  for (const card of cards) {
    for (const value of card.mechanics) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const names = [...counts.keys()].sort(
    (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b),
  );
  const lines = names.map((name, index) => `${index + 1}. ${name} — ${cardsLabel(counts.get(name) ?? 0)}`);
  return [`Keywords: ${names.length}`, ...lines].join("\n");
}

export async function getCardsByClass(client: HearthstoneClient, options: GetCardsByClassOptions): Promise<string> {
  const rawClass = cleanText(options.cardClass, "cardClass");
  const limit = normalizeLimit(options.limit, 25);
  const offset = normalizeOffset(options.offset);
  const cards = await client.getCards();
  const allowed = distinctValues(cards, cardClasses);
  const cardClass = resolveValue(rawClass, allowed, "class", "Use list_classes to see valid classes.");
  const filtered = sortCards(cards.filter((card) => cardClasses(card).includes(cardClass)));
  return cardListOutput(`Cards for class ${cardClass}`, filtered, limit, offset, "No cards found for that class.");
}

export async function getCardsBySet(client: HearthstoneClient, options: GetCardsBySetOptions): Promise<string> {
  const rawSet = cleanText(options.set, "set");
  let rawClass: string | undefined;
  if (options.cardClass !== undefined) rawClass = cleanText(options.cardClass, "cardClass");
  const limit = normalizeLimit(options.limit, 25);
  const offset = normalizeOffset(options.offset);
  const cards = await client.getCards();
  const allowedSets = distinctValues(cards, (card) => [card.set]);
  const set = resolveValue(rawSet, allowedSets, "set", "Use list_sets to see valid sets.");
  let cardClass: string | undefined;
  if (rawClass !== undefined) {
    const allowedClasses = distinctValues(cards, cardClasses);
    cardClass = resolveValue(rawClass, allowedClasses, "class", "Use list_classes to see valid classes.");
  }
  const filtered = sortCards(
    cards.filter(
      (card) => card.set === set && (cardClass === undefined || cardClasses(card).includes(cardClass)),
    ),
  );
  const title = `Cards in set ${set}${cardClass !== undefined ? ` for class ${cardClass}` : ""}`;
  return cardListOutput(title, filtered, limit, offset, "No cards found in that set.");
}
