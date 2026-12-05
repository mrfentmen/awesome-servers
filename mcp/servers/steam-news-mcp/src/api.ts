const NEWS = "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/"

const H = {
  "User-Agent": "mrfentmen-steam-news-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class SteamNewsError extends Error {}

export function normaliseAppId(value: string): string {
  const trimmed = value.trim()
  const fromUrl = trimmed.match(/(?:store\.steampowered\.com\/app|steamcommunity\.com\/app)\/(\d+)/)
  const id = fromUrl ? fromUrl[1] : trimmed
  if (!/^\d+$/.test(id)) throw new SteamNewsError(`not a Steam app id: ${value}`)
  return id
}

interface RawPost {
  gid?: string
  title?: string
  url?: string
  author?: string
  contents?: string
  feedlabel?: string
  feedname?: string
  date?: number
}

export interface Post {
  title: string
  url: string
  date: string
  author: string
  feed: string
  contents: string
}

interface Response {
  appnews?: { appid?: number; newsitems?: RawPost[] }
}

function clean(value: string): string {
  return value
    .replace(/\[(\/?)([a-z*]+)[^\]]*\]/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function toPost(raw: RawPost): Post | null {
  if (!raw.title || !raw.url) return null
  return {
    title: raw.title,
    url: raw.url,
    date: raw.date ? new Date(raw.date * 1000).toISOString().slice(0, 10) : "",
    author: raw.author ?? "",
    feed: raw.feedlabel ?? raw.feedname ?? "",
    contents: clean(raw.contents ?? ""),
  }
}

async function fetchNews(appid: string, count: number, maxlength: number): Promise<Post[]> {
  const url = new URL(NEWS)
  url.searchParams.set("appid", appid)
  url.searchParams.set("count", String(count))
  url.searchParams.set("maxlength", String(maxlength))
  let json: Response
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new SteamNewsError(`Steam news answered ${response.status}`)
    json = (await response.json()) as Response
  } catch (error) {
    if (error instanceof SteamNewsError) throw error
    throw new SteamNewsError(`Steam news unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const items = json.appnews?.newsitems
  if (!Array.isArray(items)) throw new SteamNewsError(`no news returned for app ${appid}`)
  return items.map(toPost).filter((post): post is Post => post !== null)
}

export function formatNews(appid: string, posts: Post[], body: boolean): string {
  if (posts.length === 0) return `# Steam news for app ${appid}\n\nNo posts right now.`
  const lines = posts.map((post, index) => {
    const head = `${index + 1}. ${post.date || "undated"} — ${post.title} — ${post.url}`
    return body && post.contents ? `${head}\n   ${post.contents}` : head
  })
  return `# Steam news for app ${appid}\n\n${lines.join("\n")}`
}

export async function news(appid: string, count: number, maxlength: number, body: boolean): Promise<string> {
  const id = normaliseAppId(appid)
  return formatNews(id, await fetchNews(id, count, maxlength), body)
}

export async function newsForApps(appids: string[], count: number): Promise<string> {
  const results = await Promise.all(
    appids.map(async (value) => {
      try {
        const id = normaliseAppId(value)
        const posts = await fetchNews(id, count, 160)
        const newest = posts[0]
        return newest
          ? `${id}: ${newest.date} — ${newest.title} — ${newest.url}`
          : `${id}: no posts right now`
      } catch (error) {
        return `${value}: ${error instanceof Error ? error.message : String(error)}`
      }
    }),
  )
  return `# Latest Steam news per app\n\n${results.join("\n")}`
}
