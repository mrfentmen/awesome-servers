const API = "https://games.roblox.com/v1/games"

const H = {
  "User-Agent": "mrfentmen-roblox-games-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class RobloxError extends Error {}

interface RawGame {
  id?: number
  name?: string
  description?: string
  creator?: { name?: string; type?: string }
  playing?: number
  visits?: number
  favoritedCount?: number
  maxPlayers?: number
  created?: string
  updated?: string
  genre?: string
}

export interface Game {
  id: number
  name: string
  creator: string
  playing: number
  visits: number
  favorites: number
  maxPlayers: number
  created: string
  genre: string
}

async function get<T>(url: URL): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new RobloxError(`Roblox answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof RobloxError) throw error
    throw new RobloxError(`Roblox unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function game(universeId: string): Promise<Game> {
  if (!/^\d+$/.test(universeId.trim())) throw new RobloxError(`not a Roblox universe id: ${universeId}`)
  const url = new URL(API)
  url.searchParams.set("universeIds", universeId.trim())
  const json = await get<{ data?: RawGame[] }>(url)
  const found = json.data?.[0]
  // Roblox answers unknown universe ids with a placeholder entry (id 0, "[TITLE UNAVAILABLE]"),
  // so a missing game has to be detected here instead of trusted as data.
  if (!found?.name || found.id === 0 || found.name.startsWith("[TITLE UNAVAILABLE]")) {
    throw new RobloxError(`Roblox has no game ${universeId}`)
  }
  return {
    id: found.id ?? 0,
    name: found.name,
    creator: found.creator?.name ?? "unknown",
    playing: found.playing ?? 0,
    visits: found.visits ?? 0,
    favorites: found.favoritedCount ?? 0,
    maxPlayers: found.maxPlayers ?? 0,
    created: found.created?.slice(0, 10) ?? "unknown",
    genre: found.genre ?? "unknown",
  }
}

export function formatGame(game: Game): string {
  const counts = (value: number) => new Intl.NumberFormat("en-US").format(value)
  return [
    `# ${game.name} (universe ${game.id})`,
    "",
    `- Creator: ${game.creator}`,
    `- Playing: ${counts(game.playing)}`,
    `- Visits: ${counts(game.visits)}`,
    `- Favorites: ${counts(game.favorites)}`,
    `- Max players: ${counts(game.maxPlayers)}`,
    `- Genre: ${game.genre}`,
    `- Created: ${game.created}`,
  ].join("\n")
}
