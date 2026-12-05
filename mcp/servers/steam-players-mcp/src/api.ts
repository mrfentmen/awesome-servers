const API = "https://api.steampowered.com"

export class SteamError extends Error {}

interface PlayersResponse {
  response?: { player_count?: number; result?: number }
}

interface AchievementsResponse {
  achievementpercentages?: { achievements?: { name?: string; percent?: string }[] }
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new SteamError(`Steam API answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof SteamError) throw error
    throw new SteamError(`Steam API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function app(id: number): number {
  if (!Number.isInteger(id) || id <= 0) throw new SteamError("App id must be a positive whole number")
  return id
}

export async function players(id: number): Promise<string> {
  const json = await get<PlayersResponse>(
    `${API}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${app(id)}`,
  )
  const count = json.response?.player_count
  if (count === undefined) throw new SteamError(`Steam has no player count for app ${id}`)
  return [
    `# Steam players right now`,
    "",
    `- App: ${id}`,
    `- Playing now: ${count.toLocaleString("en-US")}`,
  ].join("\n")
}

export async function achievements(id: number): Promise<string> {
  const json = await get<AchievementsResponse>(
    `${API}/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${app(id)}`,
  )
  const list = json.achievementpercentages?.achievements ?? []
  if (list.length === 0) throw new SteamError(`Steam has no achievements for app ${id}`)
  const rows = list
    .map((item) => ({ name: item.name ?? "unknown", percent: Number(item.percent ?? 0) }))
    .sort((left, right) => right.percent - left.percent)
    .slice(0, 10)
    .map((item, index) => `${index + 1}. ${item.name} — ${item.percent}%`)
  return [
    `# Steam global achievements`,
    "",
    `- App: ${id}`,
    `- Achievements tracked: ${list.length}`,
    "",
    ...rows,
  ].join("\n")
}
