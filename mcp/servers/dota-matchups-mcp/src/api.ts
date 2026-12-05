const API = "https://api.opendota.com/api"

const H = {
  "User-Agent": "mrfentmen-dota-matchups-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaMatchupError extends Error {}

interface RawHero {
  id?: number
  localized_name?: string
}

interface RawMatchup {
  hero_id?: number
  games_played?: number
  wins?: number
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new DotaMatchupError(`OpenDota answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof DotaMatchupError) throw error
    throw new DotaMatchupError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export interface Matchup {
  hero: string
  opponents: string[]
}

export async function matchups(heroId: string): Promise<Matchup> {
  if (!/^\d+$/.test(heroId.trim())) throw new DotaMatchupError(`not a Dota hero id: ${heroId}`)
  const id = heroId.trim()
  const [rows, heroes] = await Promise.all([
    get<RawMatchup[]>(`${API}/heroes/${id}/matchups`),
    get<RawHero[]>(`${API}/heroStats`),
  ])
  const names = new Map((heroes ?? []).map((hero) => [hero.id ?? 0, hero.localized_name ?? "unknown"]))
  if (!Array.isArray(rows) || rows.length === 0) throw new DotaMatchupError(`no matchup data for hero ${id}`)
  const opponents = rows
    .filter((row) => (row.games_played ?? 0) > 0)
    .sort((a, b) => (b.games_played ?? 0) - (a.games_played ?? 0))
    .slice(0, 10)
    .map((row) => {
      const games = row.games_played ?? 0
      const wins = row.wins ?? 0
      const rate = Math.round((wins / games) * 1000) / 10
      return `${names.get(row.hero_id ?? 0) ?? "unknown"}: ${rate}% wins over ${games} games`
    })
  return { hero: names.get(Number(id)) ?? `hero ${id}`, opponents }
}

export function formatMatchups(find: Matchup): string {
  return [`# Matchups for ${find.hero}`, "", ...find.opponents.map((line) => `- ${line}`)].join("\n")
}
