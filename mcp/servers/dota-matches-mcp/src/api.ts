const API = "https://api.opendota.com/api/matches"

const H = {
  "User-Agent": "mrfentmen-dota-matches-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaMatchError extends Error {}

interface RawPlayer {
  account_id?: number
  personaname?: string | null
  hero_id?: number
  kills?: number
  deaths?: number
  assists?: number
  net_worth?: number
}

interface RawMatch {
  match_id?: number
  duration?: number
  start_time?: number
  radiant_win?: boolean
  radiant_score?: number
  dire_score?: number
  game_mode?: number
  lobby_type?: number
  players?: RawPlayer[]
}

export interface Match {
  id: string
  winner: string
  score: string
  duration: string
  started: string
  mode: string
  lobby: string
  players: string[]
}

function clock(seconds: number | undefined): string {
  if (typeof seconds !== "number" || seconds <= 0) return "unknown"
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

function when(seconds: number | undefined): string {
  if (typeof seconds !== "number" || seconds <= 0) return "unknown"
  return new Date(seconds * 1000).toISOString().slice(0, 16).replace("T", " ")
}

const MODES: Record<number, string> = {
  1: "All Pick",
  2: "Captains Mode",
  3: "Random Draft",
  4: "Single Draft",
  5: "All Random",
  22: "Ranked All Pick",
  23: "Turbo",
}

const LOBBIES: Record<number, string> = {
  0: "Normal",
  1: "Practice",
  5: "Team",
  6: "Solo ranked",
  7: "Ranked",
  8: "1v1",
}

export async function match(id: string): Promise<Match> {
  if (!/^\d+$/.test(id.trim())) throw new DotaMatchError(`not a Dota match id: ${id}`)
  let json: RawMatch
  try {
    const response = await fetch(`${API}/${id.trim()}`, { headers: H, signal: AbortSignal.timeout(25000) })
    if (response.status === 404) throw new DotaMatchError(`OpenDota has no match ${id}`)
    if (!response.ok) throw new DotaMatchError(`OpenDota answered ${response.status}`)
    json = (await response.json()) as RawMatch
  } catch (error) {
    if (error instanceof DotaMatchError) throw error
    throw new DotaMatchError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!json.match_id) throw new DotaMatchError(`OpenDota has no match ${id}`)
  const players = (json.players ?? [])
    .filter((player) => typeof player.kills === "number")
    .sort((a, b) => (b.net_worth ?? 0) - (a.net_worth ?? 0))
    .slice(0, 3)
    .map((player) => {
      const name = player.personaname || (player.account_id ? String(player.account_id) : "anonymous")
      return `${name} ${player.kills ?? 0}/${player.deaths ?? 0}/${player.assists ?? 0}`
    })
  return {
    id: String(json.match_id),
    winner: json.radiant_win === true ? "Radiant" : "Dire",
    score: `${json.radiant_score ?? 0} - ${json.dire_score ?? 0}`,
    duration: clock(json.duration),
    started: when(json.start_time),
    mode: MODES[json.game_mode ?? 0] ?? `mode ${json.game_mode ?? "unknown"}`,
    lobby: LOBBIES[json.lobby_type ?? 0] ?? `lobby ${json.lobby_type ?? "unknown"}`,
    players,
  }
}

export function formatMatch(find: Match): string {
  return [
    `# Match ${find.id}`,
    "",
    `- Winner: ${find.winner}`,
    `- Score: ${find.score}`,
    `- Duration: ${find.duration}`,
    `- Started: ${find.started}`,
    `- Mode: ${find.mode}`,
    `- Lobby: ${find.lobby}`,
    find.players.length > 0 ? `- Top net worth: ${find.players.join(", ")}` : "",
    `- https://www.opendota.com/matches/${find.id}`,
  ]
    .filter((line) => line !== "")
    .join("\n")
}
