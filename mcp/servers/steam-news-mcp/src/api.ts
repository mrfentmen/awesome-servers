const API = "https://api.steampowered.com"

export class SteamNewsError extends Error {}

interface RawNews {
  appnews?: {
    appid?: number
    newsitems?: { title?: string; url?: string; date?: number; contents?: string; feedlabel?: string }[]
  }
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new SteamNewsError(`Steam API answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof SteamNewsError) throw error
    throw new SteamNewsError(`Steam API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function clean(text: string | undefined): string {
  if (!text) return "no text"
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200)
}

function when(seconds: number | undefined): string {
  if (!seconds) return "unknown date"
  return new Date(seconds * 1000).toISOString().slice(0, 10)
}

export async function news(id: number, count: number): Promise<string> {
  if (!Number.isInteger(id) || id <= 0) throw new SteamNewsError("App id must be a positive whole number")
  const json = await get<RawNews>(
    `${API}/ISteamNews/GetNewsForApp/v2/?appid=${id}&count=${count}&maxlength=300&format=json`,
  )
  const items = json.appnews?.newsitems ?? []
  if (items.length === 0) throw new SteamNewsError(`Steam has no news for app ${id}`)
  const rows = items.map((item, index) =>
    [
      `${index + 1}. ${item.title ?? "Untitled"} — ${when(item.date)}${item.feedlabel ? ` · ${item.feedlabel}` : ""}`,
      `   ${clean(item.contents)}`,
      `   ${item.url ?? ""}`,
    ].join("\n"),
  )
  return [`# Steam news`, "", `- App: ${id}`, `- Items: ${items.length}`, "", ...rows].join("\n")
}
