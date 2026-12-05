const SKINS = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json"

const H = {
  "User-Agent": "mrfentmen-cs2-items-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

let cache: Skin[] | null = null

export class Cs2ItemsError extends Error {}

interface Named {
  name?: string
}

interface RawSkin {
  id?: string
  name?: string
  weapon?: Named
  category?: Named
  rarity?: Named
  wears?: unknown
}

export interface Skin {
  id: string
  name: string
  weapon: string
  category: string
  rarity: string
  wears: number
}

function label(value: unknown): string {
  if (value && typeof value === "object" && "name" in value) {
    const name = (value as Named).name
    if (typeof name === "string" && name.length > 0) return name
  }
  return "unknown"
}

async function all(): Promise<Skin[]> {
  if (cache) return cache
  try {
    const response = await fetch(SKINS, { headers: H, signal: AbortSignal.timeout(40000) })
    if (!response.ok) throw new Cs2ItemsError(`ByMykel CS2 API answered ${response.status}`)
    const json = (await response.json()) as RawSkin[]
    if (!Array.isArray(json)) throw new Cs2ItemsError("ByMykel CS2 API returned no skin list")
    cache = json
      .filter((raw) => raw.id && raw.name)
      .map((raw) => ({
        id: raw.id as string,
        name: raw.name as string,
        weapon: label(raw.weapon),
        category: label(raw.category),
        rarity: label(raw.rarity),
        wears: Array.isArray(raw.wears) ? raw.wears.length : 0,
      }))
    return cache
  } catch (error) {
    if (error instanceof Cs2ItemsError) throw error
    throw new Cs2ItemsError(`ByMykel CS2 API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function skins(query: string | undefined, rarity: string | undefined, limit: number): Promise<Skin[]> {
  const wanted = query?.trim().toLowerCase()
  const wantedRarity = rarity?.trim().toLowerCase()
  const matches = (await all()).filter((skin) => {
    const text = `${skin.name} ${skin.weapon}`.toLowerCase()
    if (wanted && !text.includes(wanted)) return false
    if (wantedRarity && skin.rarity.toLowerCase() !== wantedRarity) return false
    return true
  })
  if (matches.length === 0) {
    const parts = [query ? `"${query}"` : "", rarity ? `rarity ${rarity}` : ""].filter(Boolean)
    throw new Cs2ItemsError(`No CS2 skins match ${parts.join(" and ")}`)
  }
  return matches.slice(0, limit)
}

export function formatSkins(query: string | undefined, rarity: string | undefined, list: Skin[]): string {
  const title = [query ? `"${query}"` : "", rarity ? `rarity ${rarity}` : ""].filter(Boolean).join(", ")
  const lines = list.map((skin, index) => {
    const wears = skin.wears > 0 ? ` — ${skin.wears} wears` : ""
    return `${index + 1}. ${skin.name} (${skin.weapon}, ${skin.rarity})${wears}`
  })
  return `# CS2 skins${title ? ` — ${title}` : ""}\n\n${lines.join("\n")}`
}
