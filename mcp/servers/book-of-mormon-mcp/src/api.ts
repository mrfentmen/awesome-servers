/**
 * The Book of Mormon — the urantia.dev scriptures API (1830 edition).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://api.urantia.dev/scriptures/book-of-mormon/:book.:chapter
 *   https://api.urantia.dev/works/search?q=...&work=book-of-mormon&limit=N&page=1
 */
const BASE = "https://api.urantia.dev"
const SLUG = "book-of-mormon"
const UA = "awesome-servers-mcp/1.0 (book-of-mormon-mcp)"
const MAX_TEXT = 18000

export class MormonError extends Error {}

export interface BookInfo {
  number: number
  name: string
  chapters: number
}

export const BOOKS: BookInfo[] = [
  { number: 1, name: "1 Nephi", chapters: 22 },
  { number: 2, name: "2 Nephi", chapters: 33 },
  { number: 3, name: "Jacob", chapters: 7 },
  { number: 4, name: "Enos", chapters: 1 },
  { number: 5, name: "Jarom", chapters: 1 },
  { number: 6, name: "Omni", chapters: 1 },
  { number: 7, name: "Words of Mormon", chapters: 1 },
  { number: 8, name: "Mosiah", chapters: 29 },
  { number: 9, name: "Alma", chapters: 63 },
  { number: 10, name: "Helaman", chapters: 16 },
  { number: 11, name: "3 Nephi", chapters: 30 },
  { number: 12, name: "4 Nephi", chapters: 1 },
  { number: 13, name: "Mormon", chapters: 9 },
  { number: 14, name: "Ether", chapters: 15 },
  { number: 15, name: "Moroni", chapters: 10 },
]

interface Passage {
  ref: string
  division?: number
  divisionTitle?: string | null
  subdivision?: number | null
  text: string
}

interface SearchRow {
  work?: { id?: string; title?: string }
  reference?: string
  text?: string
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson(url: string): Promise<Record<string, unknown>> {
  const hit = cache.get(url)
  if (hit) return hit as Record<string, unknown>
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new MormonError(`urantia.dev responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new MormonError("urantia.dev returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new MormonError("urantia.dev returned an empty reply")
    cache.set(url, data as Record<string, unknown>)
    return data as Record<string, unknown>
  } catch (e) {
    if (e instanceof MormonError) throw e
    if ((e as Error).name === "AbortError") throw new MormonError("urantia.dev request timed out")
    throw new MormonError(`urantia.dev request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cleanText(text: unknown): string {
  return String(text ?? "").replace(/\s+/g, " ").trim()
}

export function listBooks(): string {
  const totalChapters = BOOKS.reduce((sum, b) => sum + b.chapters, 0)
  const lines = [
    `The Book of Mormon — ${BOOKS.length} books, ${totalChapters} chapters`,
    "Translation: Joseph Smith (1830)",
    "",
  ]
  for (const b of BOOKS) {
    lines.push(`${b.number}. ${b.name} — ${b.chapters} ${b.chapters === 1 ? "chapter" : "chapters"}`)
  }
  lines.push("", "Use get_chapter with a book number (1–15) and chapter number, or search_scriptures to find a verse.")
  return lines.join("\n")
}

export async function getChapter(opts: { book: number; chapter: number }): Promise<string> {
  const book = opts.book
  if (!Number.isInteger(book) || book < 1 || book > BOOKS.length) {
    throw new MormonError(`book must be an integer between 1 and ${BOOKS.length}`)
  }
  const info = BOOKS[book - 1]
  const chapter = opts.chapter
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > info.chapters) {
    throw new MormonError(`chapter must be an integer between 1 and ${info.chapters} for ${info.name}`)
  }
  const data = await getJson(`${BASE}/scriptures/${SLUG}/${book}.${chapter}`)
  const body = data.data as { passages?: Passage[] } | undefined
  const passages = body?.passages ?? []
  if (!passages.length) throw new MormonError(`urantia.dev returned no text for ${info.name} ${chapter}`)
  const blocks = passages.map((p) => `${p.ref} ${cleanText(p.text)}`)
  let text = blocks.join("\n\n")
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use search_scriptures to find verses]`
  }
  return [
    `# ${info.name} ${chapter}`,
    "Translation: Joseph Smith (1830 edition)",
    `Source: ${BASE}/scriptures/${SLUG}/${book}.${chapter}`,
    "",
    text,
  ].join("\n")
}

export async function searchScriptures(opts: { query: string; limit?: number }): Promise<string> {
  const query = cleanText(opts.query)
  if (query.length < 2 || query.length > 100) throw new MormonError("query must be 2 to 100 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new MormonError("limit must be between 1 and 20")
  const params = new URLSearchParams({ q: query, work: SLUG, limit: String(limit), page: "1" })
  const data = await getJson(`${BASE}/works/search?${params.toString()}`)
  const list = (Array.isArray(data.data) ? data.data : []) as SearchRow[]
  const rows = list
    .map((row) => ({ reference: row.reference ?? "", text: cleanText(row.text) }))
    .filter((row) => row.text)
    .slice(0, limit)
  if (!rows.length) {
    return `No matches for "${query}" in The Book of Mormon.\nTry another word or spelling, or a shorter phrase.`
  }
  const meta = data.meta as { total?: number } | undefined
  const total = typeof meta?.total === "number" ? meta.total : undefined
  const lines = [`Matches for "${query}" in The Book of Mormon — showing ${rows.length}${total !== undefined ? ` of ${total}` : ""}`, ""]
  for (const row of rows) {
    const snippet = row.text.length > 320 ? `${row.text.slice(0, 319)}…` : row.text
    lines.push(`- ${row.reference || "Book of Mormon"}: "${snippet}"`)
  }
  lines.push("", "Search uses the urantia.dev text index. Use get_chapter with the reference's book and chapter to read the full chapter.")
  return lines.join("\n")
}
