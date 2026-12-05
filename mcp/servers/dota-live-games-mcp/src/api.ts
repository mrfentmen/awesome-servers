const API = "https://api.opendota.com/api/live"

const H = {
  "User-Agent": "mrfentmen-dota-live-games-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaLiveError extends Error {}

interface RawGame {
  match_id?: number
  average_mmr?: number
  team_name_radiant?: string | null
  team_name_dire?: string | null
  radiant_score?: number
  dire_score?: number
  spectators?: number
  league_id?: number
}

export interface LiveGame {
  id: string
  radiant: string
  dire: string
  score: string
  mmr: string
  spectators: string
  league: string
}

export async function liveGames(limit: number): Promise<LiveGame[]> {
  let json: RawGame[]
  try {
    const response = await fetch(API, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new DotaLiveError(`OpenDota answered ${response.status}`)
    json = (await response.json()) as RawGame[]
  } catch (error) {
    if (error instanceof DotaLiveError) throw error
    throw new DotaLiveError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new DotaLiveError("OpenDota returned no live games")
  const list = json
    .filter((game) => game.match_id)
    .slice(0, limit)
    .map((game) => ({
      id: String(game.match_id),
      // Public lobbies send an empty team name, not null.
      radiant: game.team_name_radiant?.trim() || `Radiant (${game.match_id})`,
      dire: game.team_name_dire?.trim() || `Dire (${game.match_id})`,
      score: `${game.radiant_score ?? 0} - ${game.dire_score ?? 0}`,
      mmr: typeof game.average_mmr === "number" ? String(game.average_mmr) : "unknown",
      spectators: typeof game.spectators === "number" ? String(game.spectators) : "unknown",
      league: typeof game.league_id === "number" && game.league_id > 0 ? String(game.league_id) : "none",
    }))
  if (list.length === 0) throw new DotaLiveError("No Dota games live right now")
  return list
}

export function formatLive(list: LiveGame[]): string {
  const lines = list.map((game, index) => {
    return `${index + 1}. ${game.radiant} ${game.score} ${game.dire} — ${game.mmr} MMR — ${game.spectators} spectators — league ${game.league} — https://www.opendota.com/matches/${game.id}`
  })
  return `# Dota 2 live games\n\n${lines.join("\n")}`
}
