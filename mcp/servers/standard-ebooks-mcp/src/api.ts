/**
 * Standard Ebooks — free, carefully produced public-domain ebooks.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - New releases Atom feed: https://standardebooks.org/feeds/atom/new-releases
 *  - Search (HTML): https://standardebooks.org/ebooks?query=...
 *  - Ebook page (HTML): https://standardebooks.org/ebooks/<author>/<title>[/<translator>]
 */
const UA = "awesome-servers-mcp/1.0 (standard-ebooks-mcp)"
const SITE = "https://standardebooks.org"
const MAX_TEXT = 18000

export class StandardEbooksError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html,application/atom+xml,application/xml,*/*" },
      signal: AbortSignal.timeout(25000),
    })
  } catch (e) {
    throw new StandardEbooksError(`Standard Ebooks request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new StandardEbooksError(`Standard Ebooks responded HTTP ${res.status}`)
  return res.text()
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim()
}

function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1].replace(/<[^>]+>/g, "")) : ""
}

function attr(block: string, name: string): string {
  const m = block.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`))
  return m ? decode(m[1]) : ""
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface FeedEntry {
  title: string
  author: string
  url: string
  published: string
  summary: string
}

export function parseAtomFeed(xml: string): FeedEntry[] {
  if (!/<feed\b/.test(xml)) throw new StandardEbooksError("Standard Ebooks feed did not return Atom XML")
  const out: FeedEntry[] = []
  for (const m of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)) {
    const b = m[1]
    const title = tag(b, "title")
    const authorBlock = b.match(/<author\b[^>]*>([\s\S]*?)<\/author>/)
    const author = authorBlock ? tag(authorBlock[1], "name") : ""
    const url = tag(b, "id")
    if (!title || !url) continue
    out.push({
      title,
      author,
      url,
      published: tag(b, "published") || tag(b, "updated"),
      summary: tag(b, "summary"),
    })
  }
  return out
}

export interface EbookHit {
  title: string
  author: string
  path: string
}

export function parseSearch(html: string): EbookHit[] {
  const out: EbookHit[] = []
  for (const m of html.matchAll(/<li\b([^>]*typeof="schema:Book"[^>]*)>([\s\S]*?)<\/li>/g)) {
    const path = attr(m[1], "about")
    const body = m[2]
    if (!path.startsWith("/ebooks/")) continue
    const nameMatch = body.match(/<span\b[^>]*property="schema:name"[^>]*>([\s\S]*?)<\/span>/)
    if (!nameMatch) continue
    const authorMatch = body.match(/<p\b[^>]*class="author"[^>]*>[\s\S]*?<span\b[^>]*property="schema:name"[^>]*>([\s\S]*?)<\/span>/)
    out.push({
      title: decode(nameMatch[1].replace(/<[^>]+>/g, "")),
      author: authorMatch ? decode(authorMatch[1].replace(/<[^>]+>/g, "")) : "",
      path,
    })
  }
  return out
}

export interface EbookDetail {
  title: string
  authors: string[]
  description: string
  subjects: string[]
  downloads: { label: string; url: string }[]
}

function downloadLabel(href: string): string {
  if (/\.kepub\.epub$/i.test(href)) return "KEPUB"
  if (/_advanced\.epub$/i.test(href)) return "EPUB (advanced)"
  if (/\.epub$/i.test(href)) return "EPUB"
  if (/\.azw3$/i.test(href)) return "AZW3"
  return "Download"
}

export function parseEbookPage(html: string): EbookDetail {
  const h1 = html.match(/<h1\b[^>]*property="schema:name"[^>]*>([\s\S]*?)<\/h1>/)
  if (!h1) throw new StandardEbooksError("Standard Ebooks page has no ebook details (is this an ebook URL?)")
  const title = decode(h1[1].replace(/<[^>]+>/g, ""))
  const authors: string[] = []
  for (const m of html.matchAll(/property="schema:author"[\s\S]{0,300}?<span\b[^>]*property="schema:name"[^>]*>([\s\S]*?)<\/span>/g)) {
    const a = decode(m[1].replace(/<[^>]+>/g, ""))
    if (a && !authors.includes(a)) authors.push(a)
  }
  const metaDesc = html.match(/<meta\b[^>]*name="description"[^>]*>/)
  const description = metaDesc ? attr(metaDesc[0], "content") : ""
  const subjects: string[] = []
  for (const m of html.matchAll(/href="\/subjects\/([a-z0-9-]+)"/g)) {
    if (!subjects.includes(m[1])) subjects.push(m[1])
  }
  const downloads: { label: string; url: string }[] = []
  const seen = new Set<string>()
  for (const m of html.matchAll(/href="([^"]*\/downloads\/[^"]+\.(?:epub|azw3))"/gi)) {
    const href = m[1]
    if (seen.has(href)) continue
    seen.add(href)
    downloads.push({ label: downloadLabel(href), url: href.startsWith("http") ? href : `${SITE}${href}` })
  }
  return { title, authors, description, subjects, downloads }
}

function normalizePath(input: string): string {
  let p = input.trim()
  if (p.startsWith(`${SITE}/`)) p = p.slice(SITE.length)
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname
  } catch {
    throw new StandardEbooksError("path is not a valid Standard Ebooks URL or path")
  }
  p = p.replace(/\/+$/, "")
  if (!/^\/ebooks\/[a-z0-9][a-z0-9/-]{2,200}$/.test(p)) {
    throw new StandardEbooksError("path must look like /ebooks/jules-verne/robur-the-conqueror or a full standardebooks.org ebook URL")
  }
  return p
}

export async function latestReleases(limit = 20): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new StandardEbooksError("limit must be an integer from 1 to 50")
  const entries = parseAtomFeed(await fetchText(`${SITE}/feeds/atom/new-releases`))
  if (entries.length === 0) throw new StandardEbooksError("Standard Ebooks new-releases feed has no entries")
  const shown = entries.slice(0, limit)
  const lines = shown.map((e) => `- ${e.published.slice(0, 10)}: ${e.title} — ${e.author || "unknown author"} — ${e.url}`)
  return limitText(`Standard Ebooks — new releases (showing ${shown.length} of ${entries.length})\n${lines.join("\n")}`)
}

export async function searchEbooks(query: string, limit = 20): Promise<string> {
  const q = query.trim()
  if (q.length < 1 || q.length > 100) throw new StandardEbooksError("query must be 1 to 100 characters")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new StandardEbooksError("limit must be an integer from 1 to 50")
  const html = await fetchText(`${SITE}/ebooks?query=${encodeURIComponent(q)}`)
  if (!/class="ebooks-list/.test(html)) throw new StandardEbooksError("Standard Ebooks search returned an unexpected page")
  const hits = parseSearch(html)
  const shown = hits.slice(0, limit)
  if (shown.length === 0) return `Standard Ebooks — search "${q}" (0 results)\nNo ebooks found.`
  const lines = shown.map((h) => `- ${h.title} — ${h.author || "unknown author"} — ${SITE}${h.path}`)
  return limitText(`Standard Ebooks — search "${q}" (showing ${shown.length} of ${hits.length})\n${lines.join("\n")}`)
}

export async function getEbook(path: string): Promise<string> {
  const p = normalizePath(path)
  const detail = parseEbookPage(await fetchText(`${SITE}${p}`))
  const lines = [`Standard Ebooks — ${detail.title}`]
  if (detail.authors.length) lines.push(`Authors: ${detail.authors.join(", ")}`)
  if (detail.subjects.length) lines.push(`Subjects: ${detail.subjects.join(", ")}`)
  if (detail.description) lines.push(`Description: ${detail.description}`)
  if (detail.downloads.length) {
    lines.push("Downloads:")
    for (const d of detail.downloads) lines.push(`- ${d.label}: ${d.url}`)
  } else {
    lines.push("Downloads: none found")
  }
  lines.push(`Page: ${SITE}${p}`)
  return limitText(lines.join("\n"))
}
