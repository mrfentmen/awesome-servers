const API = "https://steamspy.com/api.php"

const H = {
  "User-Agent": "mrfentmen-steamspy-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class SteamSpyError extends Error {}

interface RawApp {
  appid?: number
  name?: string
  developer?: string
  publisher?: string
  owners?: string
  ccu?: number
  positive?: number
  negative?: number
  price?: number
  tags?: Record<string, number>
}

export interface SpyApp {
  appid: string
  name: string
  developer: string
  publisher: string
  owners: string
  ccu: string
  positive: string
  negative: string
  tags: string[]
}

export function normaliseAppId(value: string): string {
  const trimmed = value.trim()
  const fromUrl = trimmed.match(/(?:store\.steampowered\.com\/app)\/(\d+)/)
  const id = fromUrl ? fromUrl[1] : trimmed
  if (!/^\d+$/.test(id)) throw new SteamSpyError(`not a Steam app id: ${value}`)
  return id
}

async function get<T>(url: URL): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new SteamSpyError(`SteamSpy answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof SteamSpyError) throw error
    throw new SteamSpyError(`SteamSpy unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function counts(value: number | undefined): string {
  if (typeof value !== "number") return "unknown"
  return new Intl.NumberFormat("en-US").format(value)
}

export async function app(appid: string): Promise<SpyApp> {
  const url = new URL(API)
  url.searchParams.set("request", "appdetails")
  url.searchParams.set("appid", appid)
  const json = await get<RawApp>(url)
  if (!json.name) throw new SteamSpyError(`SteamSpy has no app ${appid}`)
  return {
    appid,
    name: json.name,
    developer: json.developer ?? "unknown",
    publisher: json.publisher ?? "unknown",
    owners: json.owners ?? "unknown",
    ccu: counts(json.ccu),
    positive: counts(json.positive),
    negative: counts(json.negative),
    // SteamSpy hands tags back as an object of tag -> vote count, not a list.
    tags: Object.entries(json.tags ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag]) => tag),
  }
}

export function formatApp(find: SpyApp): string {
  return [
    `# ${find.name} (${find.appid})`,
    "",
    `- Developer: ${find.developer}`,
    `- Publisher: ${find.publisher}`,
    `- Owners: ${find.owners}`,
    `- Playing now: ${find.ccu}`,
    `- Reviews: ${find.positive} positive, ${find.negative} negative`,
    `- Top tags: ${find.tags.length > 0 ? find.tags.join(", ") : "none"}`,
    `- https://steamspy.com/app/${find.appid}`,
  ].join("\n")
}
