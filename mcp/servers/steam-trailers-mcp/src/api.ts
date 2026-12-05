const API = "https://store.steampowered.com/api/appdetails"

export class SteamTrailersError extends Error {}

interface RawMovie {
  id?: number
  name?: string
  thumbnail?: string
  highlight?: boolean
  webm?: { "480"?: string; "720"?: string; max?: string }
}

interface RawApp {
  success?: boolean
  data?: { name?: string; movies?: RawMovie[] }
}

export interface Trailer {
  id: string
  name: string
  link: string
  highlight: string
}

export interface TrailerList {
  app: string
  name: string
  trailers: Trailer[]
}

export async function trailers(appId: string): Promise<TrailerList> {
  if (!/^\d+$/.test(appId.trim())) throw new SteamTrailersError(`not a Steam app id: ${appId}`)
  const id = appId.trim()
  let json: Record<string, RawApp>
  try {
    const response = await fetch(`${API}?appids=${id}&l=en`, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new SteamTrailersError(`Steam answered ${response.status}`)
    json = (await response.json()) as Record<string, RawApp>
  } catch (error) {
    if (error instanceof SteamTrailersError) throw error
    throw new SteamTrailersError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const app = json[id]
  if (!app?.success || !app.data) throw new SteamTrailersError(`Steam has no app ${id}`)
  const movies = app.data.movies ?? []
  if (movies.length === 0) throw new SteamTrailersError(`Steam has no trailers for app ${id}`)
  return {
    app: id,
    name: app.data.name ?? `app ${id}`,
    trailers: movies.map((movie) => ({
      id: String(movie.id ?? "unknown"),
      name: movie.name ?? "untitled",
      link: movie.webm?.["720"] ?? movie.webm?.max ?? movie.webm?.["480"] ?? movie.thumbnail ?? "no link",
      highlight: movie.highlight ? "highlight" : "normal",
    })),
  }
}

export function formatTrailers(find: TrailerList): string {
  const lines = find.trailers.map((trailer, index) => {
    return `${index + 1}. ${trailer.name} — ${trailer.highlight} — ${trailer.link}`
  })
  return `# Steam trailers for ${find.name} (${find.app})\n\n${lines.join("\n")}`
}
