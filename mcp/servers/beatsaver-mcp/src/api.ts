const API = "https://api.beatsaver.com"

const H = {
  "User-Agent": "mrfentmen-beatsaver-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class BeatSaverError extends Error {}

interface RawMap {
  id?: string
  name?: string
  metadata?: {
    songName?: string
    songSubName?: string
    songAuthorName?: string
    levelAuthorName?: string
    duration?: number
    bpm?: number
  }
  stats?: { upvotes?: number; downvotes?: number; score?: number }
}

interface LatestResponse {
  docs?: RawMap[]
}

export interface BeatMap {
  id: string
  song: string
  artist: string
  mapper: string
  duration: string
  score: string
}

function clock(seconds: number | undefined): string {
  if (typeof seconds !== "number" || seconds <= 0) return "unknown"
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

async function get<T>(url: URL): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new BeatSaverError(`BeatSaver answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof BeatSaverError) throw error
    throw new BeatSaverError(`BeatSaver unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function latestMaps(limit: number): Promise<BeatMap[]> {
  const url = new URL(`${API}/maps/latest`)
  const json = await get<LatestResponse>(url)
  const docs = json.docs
  if (!Array.isArray(docs)) throw new BeatSaverError("BeatSaver returned no maps")
  return docs
    .filter((map) => map.id && map.metadata?.songName)
    .slice(0, limit)
    .map((map) => {
      const score = map.stats?.score
      return {
        id: map.id as string,
        song: map.metadata?.songName as string,
        artist: map.metadata?.songAuthorName ?? "unknown artist",
        mapper: map.metadata?.levelAuthorName ?? "unknown mapper",
        duration: clock(map.metadata?.duration),
        score: typeof score === "number" ? score.toFixed(1) : "unrated",
      }
    })
}

export function formatMaps(list: BeatMap[]): string {
  const lines = list.map((map, index) => {
    return `${index + 1}. ${map.song} — ${map.artist} — mapped by ${map.mapper} — ${map.duration} — ${map.score}% — https://beatsaver.com/maps/${map.id}`
  })
  return `# Latest Beat Saber maps\n\n${lines.join("\n")}`
}
