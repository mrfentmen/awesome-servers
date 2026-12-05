const API = "https://api.opendota.com/api"

const H = {
  "User-Agent": "mrfentmen-dota-players-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaPlayerError extends Error {}

interface RawProfile {
  profile?: { personaname?: string | null; name?: string | null; country_code?: string | null }
  rank_tier?: number | null
  leaderboard_rank?: number | null
  mmr_estimate?: { estimate?: number | null }
}

interface RawHero {
  hero_id?: number
  games?: number
  win?: number
}

interface RawHeroInfo {
  id?: number
  localized_name?: string
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (response.status === 404) throw new DotaPlayerError(`OpenDota has no account in ${url}`)
    if (!response.ok) throw new DotaPlayerError(`OpenDota answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof DotaPlayerError) throw error
    throw new DotaPlayerError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export interface Player {
  account: string
  name: string
  rank: string
  mmr: string
  country: string
  heroes: string[]
}

export async function player(accountId: string): Promise<Player> {
  if (!/^\d+$/.test(accountId.trim())) throw new DotaPlayerError(`not a Dota account id: ${accountId}`)
  const id = accountId.trim()
  const [profile, heroes, info] = await Promise.all([
    get<RawProfile>(`${API}/players/${id}`),
    get<RawHero[]>(`${API}/players/${id}/heroes`),
    get<RawHeroInfo[]>(`${API}/heroStats`),
  ])
  const names = new Map((info ?? []).map((hero) => [hero.id ?? 0, hero.localized_name ?? "unknown"]))
  const top = (Array.isArray(heroes) ? heroes : [])
    .filter((hero) => (hero.games ?? 0) > 0)
    .sort((a, b) => (b.games ?? 0) - (a.games ?? 0))
    .slice(0, 5)
    .map((hero) => {
      const games = hero.games ?? 0
      const wins = hero.win ?? 0
      const rate = games > 0 ? Math.round((wins / games) * 100) : 0
      return `${names.get(hero.hero_id ?? 0) ?? "unknown"}: ${games} games, ${rate}% wins`
    })
  const mmr = profile.mmr_estimate?.estimate
  return {
    account: id,
    name: profile.profile?.personaname ?? profile.profile?.name ?? "anonymous",
    rank: profile.rank_tier ? `${Math.floor(profile.rank_tier / 10)} star ${profile.rank_tier % 10}` : "unranked",
    mmr: typeof mmr === "number" && mmr > 0 ? String(Math.round(mmr)) : "unknown",
    country: profile.profile?.country_code ?? "unknown",
    heroes: top,
  }
}

export function formatPlayer(find: Player): string {
  return [
    `# Dota player ${find.name}`,
    "",
    `- Account: ${find.account}`,
    `- Rank: ${find.rank}`,
    `- MMR estimate: ${find.mmr}`,
    `- Country: ${find.country}`,
    find.heroes.length > 0 ? `- Top heroes: ${find.heroes.join("; ")}` : "",
    `- https://www.opendota.com/players/${find.account}`,
  ]
    .filter((line) => line !== "")
    .join("\n")
}
