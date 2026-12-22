/**
 * Religion news from public RSS feeds.
 *   Religion News Service — https://religionnews.com/feed/
 *   Vatican News (English) — https://www.vaticannews.va/en.rss.xml
 * Keyless: no signup, no API key, no environment variables.
 */
const RNS = "https://religionnews.com"
const RNS_FEED = `${RNS}/feed/`
const VATICAN_FEED = "https://www.vaticannews.va/en.rss.xml"
const UA = "Mozilla/5.0 (compatible; religion-news-mcp/1.0; +https://github.com/mrfentmen/awesome-servers)"

export class NewsError extends Error {}

export interface FeedItem {
  title: string
  link: string
  date: string
  author: string
  categories: string[]
  summary: string
  content: string
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
}

export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole: string, code: string) => {
    if (code.startsWith("#")) {
      const num = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(num) && num > 0 && num <= 0x10ffff ? String.fromCodePoint(num) : whole
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? whole
  })
}

function stripCdata(value: string): string {
  let v = value.trim()
  while (v.startsWith("<![CDATA[")) v = v.slice(9)
  while (v.endsWith("]]>")) v = v.slice(0, -3)
  return v.trim()
}

function tagValue(item: string, name: string): string {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i")
  const m = re.exec(item)
  return m ? stripCdata(m[1]) : ""
}

function allTags(item: string, name: string): string[] {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "gi")
  const out: string[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(item))) {
    const value = stripCdata(m[1]).trim()
    if (value) out.push(value)
  }
  return out
}

/** HTML fragment to plain text: keeps paragraph breaks, decodes entities. */
export function stripHtml(input: string): string {
  if (!input) return ""
  let h = input
  h = h.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
  h = h.replace(/<br\s*\/?>/gi, "\n")
  h = h.replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, "\n\n")
  h = h.replace(/<[^>]+>/g, " ")
  h = decodeEntities(h)
  h = h.replace(/\u00a0/g, " ")
  h = h.replace(/[ \t\f\v]+/g, " ")
  h = h.replace(/ *\n */g, "\n")
  h = h.replace(/\n{3,}/g, "\n\n")
  return h.trim()
}

function stripPromo(text: string): string {
  return text.replace(/^\s*Get RNS[^\n]{0,200}?Sign up for free!\s*/i, "").trim()
}

export function parseFeed(xml: string): FeedItem[] {
  const items: FeedItem[] = []
  const re = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(xml))) {
    const raw = m[1]
    const title = decodeEntities(tagValue(raw, "title").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
    if (!title) continue
    const link = tagValue(raw, "link").trim()
    const date = tagValue(raw, "pubDate").replace(/\s+/g, " ").trim()
    const author = decodeEntities(tagValue(raw, "dc:creator").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
    const categories = Array.from(new Set(allTags(raw, "category").map((c) => decodeEntities(c.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()).filter(Boolean)))
    const summary = decodeEntities(stripHtml(tagValue(raw, "description"))).replace(/\s*Read all\s*$/i, "").trim()
    const content = stripPromo(decodeEntities(stripHtml(tagValue(raw, "content:encoded")))).replace(/\s*Read all\s*$/i, "").trim()
    items.push({ title, link, date, author, categories, summary, content })
  }
  return items
}

async function fetchText(url: string, label: string): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "application/rss+xml, application/xml, text/xml, */*" },
    })
    if (!res.ok) throw new NewsError(`${label} returned HTTP ${res.status}`)
    const body = await res.text()
    if (!/<rss|<feed/i.test(body)) throw new NewsError(`${label} returned a page that is not an RSS feed`)
    return body
  } catch (e) {
    if (e instanceof NewsError) throw e
    if ((e as Error).name === "AbortError") throw new NewsError(`${label} request timed out`)
    throw new NewsError(`${label} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function fetchRnsFeed(url: string): Promise<string> {
  return fetchText(url, "Religion News Service")
}

function fetchVaticanFeed(): Promise<string> {
  return fetchText(VATICAN_FEED, "Vatican News")
}

function isMediaAsset(item: FeedItem): boolean {
  return /^Media Assets for\b/i.test(item.title)
}

function isoDate(pubDate: string): string {
  const t = Date.parse(pubDate)
  if (Number.isNaN(t)) return pubDate || "date unknown"
  return new Date(t).toISOString().slice(0, 10)
}

function itemLines(item: FeedItem, index: number): string[] {
  const lines = [`${index}. ${item.title}`]
  const meta = [isoDate(item.date), item.author, item.categories.join(", ")].filter((s) => s && s.length > 0)
  if (meta.length > 0) lines.push(`   ${meta.join(" · ")}`)
  if (item.summary) lines.push(`   ${item.summary}`)
  if (item.link) lines.push(`   ${item.link}`)
  return lines
}

function clampLimit(limit: number | undefined, fallback: number, max: number): number {
  return Math.min(Math.max(Math.trunc(limit ?? fallback), 1), max)
}

export async function latestNews(opts: { limit?: number } = {}): Promise<string> {
  const limit = clampLimit(opts.limit, 10, 20)
  const items = parseFeed(await fetchRnsFeed(RNS_FEED)).filter((i) => !isMediaAsset(i))
  if (items.length === 0) return "Religion News Service feed has no articles right now."
  const shown = items.slice(0, limit)
  const lines = [`Religion News Service — latest ${shown.length} of ${items.length} articles`, ""]
  shown.forEach((item, i) => lines.push(...itemLines(item, i + 1)))
  return lines.join("\n")
}

export async function searchNews(opts: { query: string; limit?: number }): Promise<string> {
  const query = opts.query.trim()
  if (query.length < 2 || query.length > 100) throw new NewsError("query must be 2 to 100 characters")
  const limit = clampLimit(opts.limit, 10, 20)
  const all = parseFeed(await fetchRnsFeed(`${RNS_FEED}?s=${encodeURIComponent(query)}`))
  const items = all.filter((i) => !isMediaAsset(i))
  if (items.length === 0) {
    return `No Religion News Service articles match "${query}" (press-kit "Media Assets" posts skipped).`
  }
  const shown = items.slice(0, limit)
  const lines = [`RNS search "${query}" — ${items.length} results${all.length !== items.length ? " (press-kit posts skipped)" : ""}`, ""]
  shown.forEach((item, i) => lines.push(...itemLines(item, i + 1)))
  if (items.length > shown.length) lines.push("", `Showing ${shown.length} of ${items.length}; raise limit to see more.`)
  return lines.join("\n")
}

export async function newsByCategory(opts: { category: string; limit?: number }): Promise<string> {
  const category = opts.category.trim()
  if (!/^[A-Za-z0-9 &/-]{2,40}$/.test(category)) throw new NewsError("category must be 2 to 40 letters, numbers, spaces or & / -")
  const limit = clampLimit(opts.limit, 10, 20)
  const all = parseFeed(await fetchRnsFeed(RNS_FEED)).filter((i) => !isMediaAsset(i))
  const wanted = category.toLowerCase()
  const matches = all.filter((item) => item.categories.some((c) => c.toLowerCase() === wanted))
  if (matches.length === 0) {
    const topics = new Map<string, number>()
    for (const item of all) for (const c of item.categories) topics.set(c, (topics.get(c) ?? 0) + 1)
    const top = [...topics.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([c]) => c)
    return `No article in the latest ${all.length} RNS articles is tagged "${category}". Current topics include: ${top.join(", ")}.`
  }
  const shown = matches.slice(0, limit)
  const lines = [`RNS articles tagged "${category}" — ${matches.length} of the latest ${all.length} articles`, ""]
  shown.forEach((item, i) => lines.push(...itemLines(item, i + 1)))
  lines.push("", "Only the latest feed window is searched; older articles are not in the RSS feed.")
  return lines.join("\n")
}

export async function newsTopics(): Promise<string> {
  const items = parseFeed(await fetchRnsFeed(RNS_FEED)).filter((i) => !isMediaAsset(i))
  if (items.length === 0) return "Religion News Service feed has no articles right now."
  const counts = new Map<string, number>()
  for (const item of items) for (const c of item.categories) counts.set(c, (counts.get(c) ?? 0) + 1)
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const lines = [`RNS topics across the latest ${items.length} articles — ${sorted.length} tags`, ""]
  sorted.forEach(([name, count], i) => lines.push(`${i + 1}. ${name} (${count})`))
  return lines.join("\n")
}

export async function getArticle(query: string): Promise<string> {
  const q = query.trim()
  if (q.length < 2 || q.length > 100) throw new NewsError("query must be 2 to 100 characters")
  const searchItems = parseFeed(await fetchRnsFeed(`${RNS_FEED}?s=${encodeURIComponent(q)}`)).filter((i) => !isMediaAsset(i))
  let item: FeedItem | undefined = searchItems[0]
  if (!item) {
    const ql = q.toLowerCase()
    const latestItems = parseFeed(await fetchRnsFeed(RNS_FEED)).filter((i) => !isMediaAsset(i))
    item = latestItems.find((i) => i.title.toLowerCase().includes(ql))
  }
  if (!item) throw new NewsError(`No RNS article found for "${q}".`)
  const body = item.content || item.summary
  const MAX = 20000
  const content =
    body.length > MAX ? `${body.slice(0, MAX)}\n\n… [truncated: ${body.length} characters total; the RSS feed carries the full text]` : body
  const lines = [`# ${item.title}`, ""]
  const meta = [`Date: ${isoDate(item.date)}`, item.author ? `Author: ${item.author}` : "", item.categories.length > 0 ? `Categories: ${item.categories.join(", ")}` : ""]
  lines.push(meta.filter(Boolean).join(" · "))
  if (item.link) lines.push(`URL: ${item.link}`)
  lines.push("", content || "(The feed entry has no article text.)")
  return lines.join("\n")
}

export async function vaticanNews(opts: { limit?: number } = {}): Promise<string> {
  const limit = clampLimit(opts.limit, 10, 20)
  const items = parseFeed(await fetchVaticanFeed())
  if (items.length === 0) return "Vatican News feed has no articles right now."
  const shown = items.slice(0, limit)
  const lines = [`Vatican News (English) — latest ${shown.length} of ${items.length} articles`, ""]
  shown.forEach((item, i) => {
    lines.push(`${i + 1}. ${item.title}`)
    const meta = [isoDate(item.date)].filter(Boolean)
    if (meta.length > 0) lines.push(`   ${meta.join(" · ")}`)
    if (item.summary) lines.push(`   ${item.summary}`)
    if (item.link) lines.push(`   ${item.link}`)
  })
  return lines.join("\n")
}
