const SKINS = "https://valorant-api.com/v1/weapons/skins"
const TIERS = "https://valorant-api.com/v1/contenttiers"

export class ValorantSkinsError extends Error {}

interface Wrapper<T> {
  data?: T
}

interface RawSkin {
  uuid?: string
  displayName?: string
  contentTierUuid?: string | null
}

interface RawTier {
  uuid?: string
  devName?: string
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new ValorantSkinsError(`valorant-api answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof ValorantSkinsError) throw error
    throw new ValorantSkinsError(`valorant-api unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export interface Skin {
  id: string
  name: string
  rarity: string
}

export async function skins(query: string | undefined, limit: number): Promise<Skin[]> {
  const [skinData, tierData] = await Promise.all([
    get<Wrapper<RawSkin[]>>(SKINS),
    get<Wrapper<RawTier[]>>(TIERS),
  ])
  const tiers = new Map((tierData.data ?? []).map((tier) => [tier.uuid ?? "", tier.devName ?? ""]))
  const wanted = query?.trim().toLowerCase()
  const list = (skinData.data ?? [])
    .filter((skin) => skin.displayName && (!wanted || skin.displayName.toLowerCase().includes(wanted)))
    .map((skin) => ({
      id: skin.uuid ?? "unknown",
      name: skin.displayName as string,
      rarity: tiers.get(skin.contentTierUuid ?? "") || "no tier",
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new ValorantSkinsError(`No Valorant skins match "${query}"`)
  return list.slice(0, limit)
}

export function formatSkins(query: string | undefined, list: Skin[]): string {
  const lines = list.map((skin, index) => `${index + 1}. ${skin.name} — ${skin.rarity}`)
  return `# Valorant skins${query ? `: ${query}` : ""}\n\n${lines.join("\n")}`
}
