const API = "https://api.opendota.com/api/proMatches"

const H = {
  "User-Agent": "mrfentmen-dota-pro-matches-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaProMatchesError extends Error {}

interface RawMatch {
  match_id?: number
  duration?: number
  start_time?: number
  radiant_name?: string | null
  dire_name?: string | null
  league_name?: string | null
  radiant_win?: boolean
  radiant_score?: number
  dire_score?: number
}

export interface ProMatch {
  id: string
  radiant: string
  dire: string
  score: string
  winner: string
  league: string
  duration: string
  started: string
}

function clock(seconds: number | undefined): string {
  if (typeof seconds !== "number" || seconds <= 0) return "unknown"
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

function when(seconds: number | undefined): string {
  if (typeof seconds !== "number" || seconds <= 0) return "unknown"
  return new Date(seconds * 1000).toISOString().slice(0, 10)
}

export async function proMatches(limit: number): Promise<ProMatch[]> {
  let json: RawMatch[]
  try {
    const response = await fetch(API, { headers: H, signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new DotaProMatchesError(`OpenDota answered ${response.status}`)
    json = (await response.json()) as RawMatch[]
  } catch (error) {
    if (error instanceof DotaProMatchesError) throw error
    throw new DotaProMatchesError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new DotaProMatchesError("OpenDota returned no pro matches")
  const list = json
    .filter((match) => match.match_id)
    .map((match) => ({
      id: String(match.match_id),
      radiant: match.radiant_name ?? "Radiant",
      dire: match.dire_name ?? "Dire",
      score: `${match.radiant_score ?? 0} - ${match.dire_score ?? 0}`,
      winner: match.radiant_win === true ? "Radiant" : "Dire",
      league: match.league_name ?? "unknown league",
      duration: clock(match.duration),
      started: when(match.start_time),
    }))
    .slice(0, limit)
  if (list.length === 0) throw new DotaProMatchesError("No pro matches right now")
  return list
}

export function formatProMatches(list: ProMatch[]): string {
  const lines = list.map((match, index) => {
    return `${index + 1}. ${match.radiant} ${match.score} ${match.dire} — ${match.winner} won — ${match.league} — ${match.duration} — ${match.started} — https://www.opendota.com/matches/${match.id}`
  })
  return `# Recent Dota 2 pro matches\n\n${lines.join("\n")}`
}
