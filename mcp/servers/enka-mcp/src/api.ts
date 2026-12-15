export type Game = "genshin" | "hsr" | "zzz";

export interface EnkaClientOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  minIntervalMs?: number;
  timeoutMs?: number;
  baseUrl?: string;
}

const GAMES: Record<Game, { label: string; path: string }> = {
  genshin: { label: "Genshin Impact", path: "" },
  hsr: { label: "Honkai: Star Rail", path: "hsr/" },
  zzz: { label: "Zenless Zone Zero", path: "zzz/" },
};

const API_BASE = "https://enka.network/api";
const USER_AGENT = "enka-mcp/1.0.1 (+https://github.com/mrfentmen/awesome-servers)";
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MIN_INTERVAL_MS = 1_000;
const DEFAULT_TTL_SECONDS = 60;

export class EnkaError extends Error {
  status?: number;
  code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = "EnkaError";
    this.status = status;
    this.code = code;
  }
}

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

function normalizeUid(value: string | number): string {
  const uid = String(value).trim();
  if (!/^\d{5,15}$/.test(uid)) {
    throw new EnkaError(`UID must be 5 to 15 digits (got "${String(value)}").`);
  }
  return uid;
}

function normalizeAvatarId(value: string | number): string {
  const id = String(value).trim();
  if (!/^\d{1,15}$/.test(id)) {
    throw new EnkaError(`avatar_id must be digits only (got "${String(value)}").`);
  }
  return id;
}

function errorMessage(status: number, code: string | undefined, message: string | undefined, label: string): string {
  if (status === 400) {
    return `Enka rejected the UID for ${label} (HTTP 400${code ? `, ${code}` : ""}): ${message ?? "The UID is not valid for this game."}`;
  }
  if (status === 404) {
    if (code === "profile_unavailable") {
      return "Player exists, but the profile is unavailable and Enka returned no public showcase (HTTP 404, profile_unavailable).";
    }
    if (code === "not_found") {
      return `Player not found for ${label} (HTTP 404, not_found). Check the UID and game.`;
    }
    return `Player not found or showcase unavailable for ${label} (HTTP 404${code ? `, ${code}` : ""}). Check the UID and game.`;
  }
  if (status === 424) {
    return "Enka reports game maintenance or an API break after a game update (HTTP 424). Try again later.";
  }
  if (status === 429) {
    return "Enka rate limit reached (HTTP 429). Wait before retrying; do not send many UID requests quickly.";
  }
  if (status >= 500) {
    return `Enka server error (HTTP ${status}${code ? `, ${code}` : ""}). Try again later.`;
  }
  return `Enka returned HTTP ${status}${code ? ` (${code})` : ""}${message ? `: ${message}` : ""}.`;
}

export class EnkaClient {
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly minIntervalMs: number;
  private readonly timeoutMs: number;
  private readonly baseUrl: string;
  private readonly cache = new Map<string, { expiresAt: number; data: unknown }>();
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private gate: Promise<void> = Promise.resolve();

  constructor(options: EnkaClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.baseUrl = (options.baseUrl ?? API_BASE).replace(/\/+$/, "");
  }

  async getUid(uid: string | number, game: Game, infoOnly = false): Promise<unknown> {
    const meta = GAMES[game];
    if (meta === undefined) {
      throw new EnkaError(`Unknown game "${String(game)}". Use genshin, hsr, or zzz.`);
    }
    const normalizedUid = normalizeUid(uid);
    const path = `${meta.path}uid/${normalizedUid}/${infoOnly ? "?info" : ""}`;
    const cached = this.cache.get(path);
    if (cached !== undefined && this.now() < cached.expiresAt) return cached.data;
    const run = this.gate.then(() => this.fetchUid(path, meta.label));
    this.gate = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async fetchUid(path: string, label: string): Promise<unknown> {
    const cached = this.cache.get(path);
    if (cached !== undefined && this.now() < cached.expiresAt) return cached.data;

    const waitMs = this.minIntervalMs - (this.now() - this.lastRequestAt);
    if (waitMs > 0) await this.sleep(waitMs);
    this.lastRequestAt = this.now();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(`${this.baseUrl}/${path}`, {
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
        const body = obj(payload);
        const code = text(body.code);
        const message = text(body.message);
        throw new EnkaError(errorMessage(response.status, code, message, label), response.status, code);
      }
      if (payload === undefined) {
        throw new EnkaError("Enka returned a response that was not valid JSON.");
      }
      const ttl = toNum(obj(payload).ttl) ?? DEFAULT_TTL_SECONDS;
      if (ttl > 0) {
        this.cache.set(path, { expiresAt: this.now() + ttl * 1000, data: payload });
      }
      return payload;
    } catch (error) {
      if (error instanceof EnkaError) throw error;
      if (controller.signal.aborted) {
        const seconds = this.timeoutMs >= 1000 ? `${Math.round(this.timeoutMs / 1000)}s` : `${this.timeoutMs}ms`;
        throw new EnkaError(`Enka request timed out after ${seconds}.`);
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new EnkaError(`Could not reach Enka: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

interface PlayerSummary {
  label: string;
  uid: string;
  nickname?: string;
  level?: number;
  worldLevel?: number;
  signature?: string;
  achievements?: number;
  platform?: string;
  friendCount?: number;
  region?: string;
  ttl?: number;
  owner?: { username?: string; hash?: string };
  profileUnavailable: boolean;
}

interface WeaponSummary {
  itemId?: string;
  level?: number;
  promoteLevel?: number;
  refinement?: string;
  rank?: number;
  breakLevel?: number;
  upgradeLevel?: number;
}

interface GearSummary {
  itemId?: string;
  slot?: string;
  level?: number;
  rank?: number;
  setId?: string;
}

interface AvatarBuild {
  id: string;
  level?: number;
  ascension?: number;
  rank?: number;
  friendship?: number;
  talents: number[];
  weapon?: WeaponSummary;
  artifacts: GearSummary[];
}

function extractPlayer(data: unknown, game: Game, uid: string): PlayerSummary {
  const root = obj(data);
  const ownerRaw = obj(root.owner);
  const username = text(ownerRaw.username);
  const hash = text(ownerRaw.hash);
  const owner = username !== undefined || hash !== undefined ? { username, hash } : undefined;
  const base: PlayerSummary = {
    label: GAMES[game].label,
    uid,
    region: text(root.region),
    ttl: toNum(root.ttl),
    owner,
    profileUnavailable: root.profileUnavailable === true,
  };

  if (game === "genshin") {
    const player = obj(root.playerInfo);
    return {
      ...base,
      nickname: text(player.nickname),
      level: toNum(player.level),
      worldLevel: toNum(player.worldLevel),
      signature: text(player.signature),
      achievements: toNum(player.finishAchievementNum),
    };
  }
  if (game === "hsr") {
    const detail = obj(root.detailInfo);
    const record = obj(detail.recordInfo);
    return {
      ...base,
      nickname: text(detail.nickname),
      level: toNum(detail.level),
      worldLevel: toNum(detail.worldLevel),
      signature: text(detail.signature),
      achievements: toNum(record.achievementCount),
      platform: text(detail.platform),
      friendCount: toNum(detail.friendCount),
    };
  }
  const playerInfo = obj(root.PlayerInfo);
  const social = obj(playerInfo.SocialDetail);
  const profile = obj(social.ProfileDetail);
  return {
    ...base,
    nickname: text(profile.Nickname),
    level: toNum(profile.Level),
    signature: text(social.Desc),
  };
}

function formatPlayerHeader(player: PlayerSummary): string[] {
  const lines = [
    `Game: ${player.label}`,
    `UID: ${player.uid}`,
    `Nickname: ${player.nickname ?? "Unknown"}`,
    `Level: ${player.level ?? "Unknown"}`,
  ];
  if (player.worldLevel !== undefined) lines.push(`World level: ${player.worldLevel}`);
  if (player.region !== undefined) lines.push(`Region: ${player.region}`);
  if (player.signature !== undefined) lines.push(`Signature: ${player.signature}`);
  if (player.achievements !== undefined) lines.push(`Achievements: ${player.achievements}`);
  if (player.platform !== undefined) lines.push(`Platform: ${player.platform}`);
  if (player.friendCount !== undefined) lines.push(`Friends: ${player.friendCount}`);
  if (player.owner !== undefined) {
    lines.push(`Enka profile: ${player.owner.username ?? "unknown"}${player.owner.hash ? ` (${player.owner.hash})` : ""}`);
  }
  if (player.profileUnavailable) lines.push("Profile unavailable: true (showcase data may be limited).");
  if (player.ttl !== undefined) lines.push(`Cache TTL: ${player.ttl}s`);
  return lines;
}

function extractGenshinAvatar(raw: unknown): AvatarBuild | undefined {
  const avatar = obj(raw);
  const id = text(avatar.avatarId);
  if (id === undefined) return undefined;
  const props = obj(avatar.propMap);
  const levelProp = obj(props["4001"]);
  const ascensionProp = obj(props["1002"]);
  const skills = obj(avatar.skillLevelMap);
  const talents = Object.keys(skills)
    .sort((left, right) => Number(left) - Number(right))
    .map((key) => toNum(skills[key]))
    .filter((value): value is number => value !== undefined);

  let weapon: WeaponSummary | undefined;
  const artifacts: GearSummary[] = [];
  for (const rawEntry of list(avatar.equipList)) {
    const entry = obj(rawEntry);
    const flat = obj(entry.flat);
    const itemId = text(entry.itemId);
    if (isObj(entry.weapon)) {
      const weaponData = obj(entry.weapon);
      const affix = Object.entries(obj(weaponData.affixMap))
        .map(([key, value]) => `${key}=${String(value)}`)
        .join(" ");
      weapon = {
        itemId,
        level: toNum(weaponData.level),
        promoteLevel: toNum(weaponData.promoteLevel),
      };
      if (affix !== "") weapon.refinement = affix;
    } else if (isObj(entry.reliquary) || flat.itemType === "ITEM_RELIQUARY") {
      const reliquary = obj(entry.reliquary);
      artifacts.push({
        itemId,
        slot: text(flat.equipType),
        level: toNum(reliquary.level),
        rank: toNum(flat.rankLevel),
        setId: text(flat.setId),
      });
    }
  }

  return {
    id,
    level: toNum(levelProp.val) ?? toNum(levelProp.ival),
    ascension: toNum(ascensionProp.val) ?? toNum(ascensionProp.ival),
    friendship: toNum(obj(avatar.fetterInfo).expLevel),
    talents,
    weapon,
    artifacts,
  };
}

function extractHsrAvatar(raw: unknown): AvatarBuild | undefined {
  const avatar = obj(raw);
  const id = text(avatar.avatarId);
  if (id === undefined) return undefined;
  const talents = list(avatar.skillTreeList)
    .map((rawNode) => ({ pointId: toNum(obj(rawNode).pointId), level: toNum(obj(rawNode).level) }))
    .sort((left, right) => (left.pointId ?? 0) - (right.pointId ?? 0))
    .map((node) => node.level)
    .filter((value): value is number => value !== undefined);
  const equipment = obj(avatar.equipment);
  const weapon =
    Object.keys(equipment).length > 0
      ? {
          itemId: text(equipment.tid),
          level: toNum(equipment.level),
          promoteLevel: toNum(equipment.promotion),
          rank: toNum(equipment.rank),
        }
      : undefined;
  const artifacts: GearSummary[] = list(avatar.relicList).map((rawRelic) => {
    const relic = obj(rawRelic);
    const flat = obj(relic._flat);
    return {
      itemId: text(relic.tid),
      slot: text(relic.type),
      level: toNum(relic.level),
      setId: text(flat.setID) ?? text(flat.setName),
    };
  });
  return {
    id,
    level: toNum(avatar.level),
    ascension: toNum(avatar.promotion),
    rank: toNum(avatar.rank),
    talents,
    weapon,
    artifacts,
  };
}

function extractZzzAvatar(raw: unknown): AvatarBuild | undefined {
  const avatar = obj(raw);
  const id = text(avatar.Id);
  if (id === undefined) return undefined;
  const talents = list(avatar.SkillLevelList)
    .map((rawSkill) => ({ index: toNum(obj(rawSkill).Index), level: toNum(obj(rawSkill).Level) }))
    .sort((left, right) => (left.index ?? 0) - (right.index ?? 0))
    .map((skill) => skill.level)
    .filter((value): value is number => value !== undefined);
  const weaponData = obj(avatar.Weapon);
  const weapon =
    Object.keys(weaponData).length > 0
      ? {
          itemId: text(weaponData.Id),
          level: toNum(weaponData.Level),
          breakLevel: toNum(weaponData.BreakLevel),
          upgradeLevel: toNum(weaponData.UpgradeLevel),
        }
      : undefined;
  const artifacts: GearSummary[] = list(avatar.EquippedList).map((rawEquip) => {
    const equip = obj(rawEquip);
    const gear = obj(equip.Equipment);
    return {
      itemId: text(gear.Id),
      slot: text(equip.Slot),
      level: toNum(gear.Level),
    };
  });
  return {
    id,
    level: toNum(avatar.Level),
    ascension: toNum(avatar.PromotionLevel),
    rank: toNum(avatar.TalentLevel),
    talents,
    weapon,
    artifacts,
  };
}

function isAvatarBuild(value: AvatarBuild | undefined): value is AvatarBuild {
  return value !== undefined;
}

function extractAvatars(data: unknown, game: Game): AvatarBuild[] {
  const root = obj(data);
  if (game === "genshin") {
    return list(root.avatarInfoList).map(extractGenshinAvatar).filter(isAvatarBuild);
  }
  if (game === "hsr") {
    return list(obj(root.detailInfo).avatarDetailList).map(extractHsrAvatar).filter(isAvatarBuild);
  }
  return list(obj(obj(root.PlayerInfo).ShowcaseDetail).AvatarList).map(extractZzzAvatar).filter(isAvatarBuild);
}

function formatAvatarBuild(avatar: AvatarBuild): string[] {
  const lines = [`Character: ${avatar.id}`, `Level: ${avatar.level ?? "Unknown"}`];
  if (avatar.ascension !== undefined) lines.push(`Ascension/Promotion: ${avatar.ascension}`);
  if (avatar.rank !== undefined) lines.push(`Eidolon/Mindscape: ${avatar.rank}`);
  if (avatar.friendship !== undefined) lines.push(`Friendship: ${avatar.friendship}`);
  if (avatar.talents.length > 0) lines.push(`Skill levels: ${avatar.talents.join("/")}`);
  if (avatar.weapon !== undefined) {
    const weapon = avatar.weapon;
    const parts = [`item ${weapon.itemId ?? "unknown"}`, `Lv ${weapon.level ?? "unknown"}`];
    if (weapon.promoteLevel !== undefined) parts.push(`promote ${weapon.promoteLevel}`);
    if (weapon.refinement !== undefined) parts.push(`affix ${weapon.refinement}`);
    if (weapon.rank !== undefined) parts.push(`rank ${weapon.rank}`);
    if (weapon.breakLevel !== undefined) parts.push(`break ${weapon.breakLevel}`);
    if (weapon.upgradeLevel !== undefined) parts.push(`upgrade ${weapon.upgradeLevel}`);
    lines.push(`Weapon: ${parts.join(", ")}`);
  } else {
    lines.push("Weapon: none");
  }
  if (avatar.artifacts.length === 0) {
    lines.push("Gear: none");
  } else {
    lines.push(`Gear (${avatar.artifacts.length}):`);
    for (const gear of avatar.artifacts) {
      const parts = [`slot=${gear.slot ?? "unknown"}`, `item=${gear.itemId ?? "unknown"}`, `Lv=${gear.level ?? "unknown"}`];
      if (gear.rank !== undefined) parts.push(`rank=${gear.rank}`);
      if (gear.setId !== undefined) parts.push(`set=${gear.setId}`);
      lines.push(`  - ${parts.join(", ")}`);
    }
  }
  return lines;
}

export async function getPlayerInfo(client: EnkaClient, uid: string | number, game: Game): Promise<string> {
  const normalizedUid = normalizeUid(uid);
  const data = await client.getUid(normalizedUid, game, true);
  return formatPlayerHeader(extractPlayer(data, game, normalizedUid)).join("\n");
}

export async function getShowcase(client: EnkaClient, uid: string | number, game: Game): Promise<string> {
  const normalizedUid = normalizeUid(uid);
  const data = await client.getUid(normalizedUid, game);
  const player = extractPlayer(data, game, normalizedUid);
  const avatars = extractAvatars(data, game);
  const lines = formatPlayerHeader(player);
  lines.push("", `Showcase (${avatars.length}):`);
  if (avatars.length === 0) {
    lines.push("No showcase characters returned. The showcase is private or empty.");
  } else {
    avatars.forEach((avatar, index) => {
      const ascension = avatar.ascension === undefined ? "" : ` (ascension/promotion ${avatar.ascension})`;
      const weapon = avatar.weapon === undefined ? "no weapon" : "weapon included";
      lines.push(`${index + 1}. Character ${avatar.id} — Lv ${avatar.level ?? "Unknown"}${ascension} — ${avatar.artifacts.length} gear, ${weapon}`);
    });
  }
  return lines.join("\n");
}

export async function listCharacters(client: EnkaClient, uid: string | number, game: Game): Promise<string> {
  const normalizedUid = normalizeUid(uid);
  const data = await client.getUid(normalizedUid, game);
  const player = extractPlayer(data, game, normalizedUid);
  const avatars = extractAvatars(data, game);
  const lines = [
    `Game: ${player.label}`,
    `UID: ${player.uid}`,
    `Nickname: ${player.nickname ?? "Unknown"}`,
    `Characters (${avatars.length}):`,
  ];
  if (avatars.length === 0) {
    lines.push("No showcase characters available. The showcase is private or empty.");
  } else {
    avatars.forEach((avatar, index) => lines.push(`${index + 1}. ${avatar.id} — Lv ${avatar.level ?? "Unknown"}`));
  }
  return lines.join("\n");
}

export async function getCharacterBuilds(client: EnkaClient, uid: string | number, game: Game): Promise<string> {
  const normalizedUid = normalizeUid(uid);
  const data = await client.getUid(normalizedUid, game);
  const player = extractPlayer(data, game, normalizedUid);
  const avatars = extractAvatars(data, game);
  const lines = formatPlayerHeader(player);
  lines.push("", `Builds (${avatars.length}):`);
  if (avatars.length === 0) {
    lines.push("No showcase characters available. The showcase is private or empty.");
    return lines.join("\n");
  }
  for (const avatar of avatars) lines.push("", ...formatAvatarBuild(avatar));
  return lines.join("\n");
}

export async function summarizeBuild(
  client: EnkaClient,
  uid: string | number,
  game: Game,
  avatarId?: string | number,
): Promise<string> {
  const normalizedUid = normalizeUid(uid);
  const wantedId = avatarId === undefined ? undefined : normalizeAvatarId(avatarId);
  const data = await client.getUid(normalizedUid, game);
  const player = extractPlayer(data, game, normalizedUid);
  const avatars = extractAvatars(data, game);
  const first = avatars[0];
  if (first === undefined) {
    throw new EnkaError("No showcase characters available for this player (showcase is private or empty).");
  }
  let selected = first;
  if (wantedId !== undefined) {
    const match = avatars.find((avatar) => avatar.id === wantedId);
    if (match === undefined) {
      throw new EnkaError(`Character ${wantedId} is not in the showcase. Available IDs: ${avatars.map((avatar) => avatar.id).join(", ")}.`);
    }
    selected = match;
  }
  return [...formatPlayerHeader(player), "", ...formatAvatarBuild(selected)].join("\n");
}
