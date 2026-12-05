const API = "https://scoresaber.com/api"

const H = {
  "User-Agent": "mrfentmen-scoresaber-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class ScoreSaberError extends Error {}

interface RawLeaderboard {
  id?: number
  songName?: string
  songAuthorName?: string
  levelAuthorName?: string
  difficulty?: string | { difficulty?: string }
  plays?: number
  stars?: number
}

interface Response {
  leaderboards?: RawLeaderboard[]
  metadata?: { total?: number }
}

export interface MapLeaderboard {
  id: number
  song: string
  artist: string
  mapper: string
  difficulty: string
  plays: string
  stars: string
}

function difficultyOf(value: RawLeaderboard["difficulty"]): string {
  if (typeof value === "string") return value
  if (value && typeof value === "object" && typeof value.difficulty === "string") return value.difficulty
  return "unknown"
}

async function get(url: URL): Promise<Response> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new ScoreSaberError(`ScoreSaber answered ${response.status}`)
    return (await response.json()) as Response
  } catch (error) {
    if (error instanceof ScoreSaberError) throw error
    throw new ScoreSaberError(`ScoreSaber unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function leaderboards(page: number): Promise<MapLeaderboard[]> {
  const url = new URL(`${API}/leaderboards`)
  url.searchParams.set("page", String(page))
  const json = await get(url)
  const list = json.leaderboards
  if (!Array.isArray(list)) throw new ScoreSaberError("ScoreSaber returned no leaderboards")
  const mapped = list
    .filter((item) => typeof item.id === "number" && item.songName)
    .map((item) => ({
      id: item.id as number,
      song: item.songName as string,
      artist: item.songAuthorName ?? "unknown artist",
      mapper: item.levelAuthorName ?? "unknown mapper",
      difficulty: difficultyOf(item.difficulty),
      plays: new Intl.NumberFormat("en-US").format(item.plays ?? 0),
      stars: typeof item.stars === "number" ? `${item.stars.toFixed(2)} stars` : "unranked",
    }))
  if (mapped.length === 0) throw new ScoreSaberError(`No leaderboards on page ${page}`)
  return mapped
}

export function formatLeaderboards(page: number, list: MapLeaderboard[]): string {
  const lines = list.map((item, index) => {
    return `${index + 1}. ${item.song} — ${item.artist} — ${item.difficulty} — ${item.plays} plays — ${item.stars} — https://scoresaber.com/leaderboard/${item.id}`
  })
  return `# ScoreSaber leaderboards, page ${page}\n\n${lines.join("\n")}`
}
