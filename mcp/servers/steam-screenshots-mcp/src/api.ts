const API = "https://store.steampowered.com/api/appdetails"

export class SteamScreenshotsError extends Error {}

interface RawScreenshot {
  id?: number
  path_thumbnail?: string
  path_full?: string
}

interface RawApp {
  success?: boolean
  data?: { name?: string; screenshots?: RawScreenshot[] }
}

export interface Screenshot {
  id: string
  full: string
  thumbnail: string
}

export interface ScreenshotList {
  app: string
  name: string
  shots: Screenshot[]
}

export async function screenshots(appId: string): Promise<ScreenshotList> {
  if (!/^\d+$/.test(appId.trim())) throw new SteamScreenshotsError(`not a Steam app id: ${appId}`)
  const id = appId.trim()
  let json: Record<string, RawApp>
  try {
    const response = await fetch(`${API}?appids=${id}&l=en`, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new SteamScreenshotsError(`Steam answered ${response.status}`)
    json = (await response.json()) as Record<string, RawApp>
  } catch (error) {
    if (error instanceof SteamScreenshotsError) throw error
    throw new SteamScreenshotsError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const app = json[id]
  if (!app?.success || !app.data) throw new SteamScreenshotsError(`Steam has no app ${id}`)
  const shots = app.data.screenshots ?? []
  if (shots.length === 0) throw new SteamScreenshotsError(`Steam has no screenshots for app ${id}`)
  return {
    app: id,
    name: app.data.name ?? `app ${id}`,
    shots: shots.map((shot) => ({
      id: String(shot.id ?? "unknown"),
      full: shot.path_full ?? "no image",
      thumbnail: shot.path_thumbnail ?? "no thumbnail",
    })),
  }
}

export function formatScreenshots(find: ScreenshotList): string {
  const lines = find.shots.map((shot, index) => {
    return `${index + 1}. ${shot.full} — thumbnail ${shot.thumbnail}`
  })
  return `# Steam screenshots for ${find.name} (${find.app})\n\n${lines.join("\n")}`
}
