/**
 * Code of Canon Law (1983, English) — the Vatican archive.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Index: https://www.vatican.va/archive/cod-iuris-canonici/cic_index_en.html
 * Pages: https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_libN-cannA-B_en.html
 *
 * The archive has no search endpoint; this server fetches the 43 canon-range
 * pages on demand, parses each canon and caches pages in memory.
 */
const INDEX_URL = "https://www.vatican.va/archive/cod-iuris-canonici/cic_index_en.html"
const PAGE_BASE = "https://www.vatican.va/archive/cod-iuris-canonici/eng/documents"
const UA = "awesome-servers-mcp/1.0 (canon-law-mcp)"
const MAX_TEXT = 20000
const MAX_RANGE = 25

export class CanonError extends Error {}

export interface PageRef {
  lib: number
  from: number
  to: number
  title: string
  url: string
}

export const BOOK_NAMES: Record<number, string> = {
  1: "General Norms",
  2: "The People of God",
  3: "The Teaching Function of the Church",
  4: "The Sanctifying Function of the Church",
  5: "The Temporal Goods of the Church",
  6: "Sanctions in the Church",
  7: "Processes",
}

let indexCache: { pages: PageRef[]; total: number } | null = null
const pageCache = new Map<string, Map<number, string>>()

export function resetCache(): void {
  indexCache = null
  pageCache.clear()
}

function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
}

function stripTags(input: string): string {
  return decodeEntities(input.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim()
}

async function fetchText(url: string): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "text/html", "user-agent": UA },
    })
    if (!res.ok) throw new CanonError(`Vatican.va responded HTTP ${res.status}`)
    const body = await res.text()
    if (!body.trim()) throw new CanonError("Vatican.va returned an empty page")
    return body
  } catch (e) {
    if (e instanceof CanonError) throw e
    if ((e as Error).name === "AbortError") throw new CanonError("Vatican.va request timed out")
    throw new CanonError(`Vatican.va request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function loadIndex(): Promise<{ pages: PageRef[]; total: number }> {
  if (indexCache) return indexCache
  const html = await fetchText(INDEX_URL)
  const byKey = new Map<string, PageRef>()
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi
  let match: RegExpExecArray | null
  while ((match = linkRe.exec(html)) !== null) {
    const attrs = match[1]
    const hrefMatch = /href\s*=\s*["']([^"']+)["']/i.exec(attrs)
    if (!hrefMatch) continue
    const href = hrefMatch[1]
    const fileMatch = /cic_lib(\d+)-cann(\d+)-(\d+)_en\.html/i.exec(href)
    if (!fileMatch) continue
    const lib = Number(fileMatch[1])
    const from = Number(fileMatch[2])
    const to = Number(fileMatch[3])
    if (!Number.isInteger(lib) || lib < 1 || lib > 7 || from < 1 || to < from) continue
    const key = `${lib}:${from}:${to}`
    const title = stripTags(match[2])
    const existing = byKey.get(key)
    if (!existing) {
      byKey.set(key, {
        lib,
        from,
        to,
        title: title || `Cann. ${from} - ${to}`,
        url: `${PAGE_BASE}/cic_lib${lib}-cann${from}-${to}_en.html`,
      })
    } else if (existing.title === `Cann. ${from} - ${to}` && title) {
      existing.title = title
    }
  }
  const pages = [...byKey.values()].sort((a, b) => a.lib - b.lib || a.from - b.from)
  if (pages.length < 3) {
    throw new CanonError(`Vatican.va index returned only ${pages.length} canon sections; the page layout may have changed`)
  }
  const total = pages.reduce((max, p) => Math.max(max, p.to), 0)
  for (let i = 0; i < pages.length; i += 1) {
    const expected = i === 0 ? 1 : pages[i - 1].to + 1
    if (pages[i].from !== expected) {
      throw new CanonError(`Vatican.va index has a gap before Cann. ${pages[i].from} (expected ${expected})`)
    }
  }
  indexCache = { pages, total }
  return indexCache
}

function pageToLines(html: string): string[] {
  const cleaned = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]*>/g, "")
  return decodeEntities(cleaned)
    .replace(/\u00a0/g, " ")
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
}

/**
 * Parse one canon-range page. Only sequential canon numbers (from..to) are
 * accepted, so earlier-version appendix blocks and stray numbers are skipped.
 */
export function parseCanons(html: string, from: number, to: number): Map<number, string> {
  const lines = pageToLines(html)
  const found = new Map<number, string>()
  let expected = from
  let current: number | null = null
  let buf: string[] = []
  const flush = () => {
    if (current === null) return
    const text = buf
      .join("\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
    if (text) found.set(current, text)
    buf = []
  }
  for (const line of lines) {
    if (!line) continue
    if (/^\[(?:Earlier|Original)\s+version\]$/i.test(line)) {
      flush()
      current = null
      continue
    }
    const m = /^(?:n\s+)?Can\.\s*(\d+)\b\s*(.*)$/.exec(line)
    if (m) {
      const num = Number(m[1])
      if (num === expected && expected <= to) {
        flush()
        current = num
        expected += 1
        if (m[2].trim()) buf.push(m[2].trim())
      }
      continue
    }
    if (current !== null) buf.push(line)
  }
  flush()
  return found
}

async function loadPage(page: PageRef): Promise<Map<number, string>> {
  const cached = pageCache.get(page.url)
  if (cached) return cached
  const html = await fetchText(page.url)
  const parsed = parseCanons(html, page.from, page.to)
  pageCache.set(page.url, parsed)
  return parsed
}

function pageForCanon(pages: PageRef[], n: number): PageRef | undefined {
  return pages.find((p) => n >= p.from && n <= p.to)
}

export async function listSections(): Promise<string> {
  const { pages, total } = await loadIndex()
  const books = [...new Set(pages.map((p) => p.lib))].sort((a, b) => a - b)
  const lines = [
    `Code of Canon Law (1983) — ${books.length} books · ${pages.length} sections · ${total} canons`,
    "",
  ]
  for (const lib of books) {
    lines.push(`Book ${lib}${BOOK_NAMES[lib] ? ` — ${BOOK_NAMES[lib]}` : ""}:`)
    for (const page of pages.filter((p) => p.lib === lib)) {
      lines.push(`  Cann. ${page.from}-${page.to} — ${page.title}`)
    }
  }
  lines.push("", "Read canons with get_canon (one) or get_canons (up to 25 in a row). Use search_canon_law to search the text.")
  return lines.join("\n")
}

async function readCanons(pages: PageRef[], from: number, to: number): Promise<Map<number, string>> {
  const result = new Map<number, string>()
  const touched = new Set<string>()
  for (let n = from; n <= to; n += 1) {
    const page = pageForCanon(pages, n)
    if (!page) throw new CanonError(`No Vatican page covers canon ${n}`)
    const parsed = await loadPage(page)
    const text = parsed.get(n)
    if (!text) throw new CanonError(`Canon ${n} was not found on ${page.url}`)
    result.set(n, text)
    touched.add(page.url)
  }
  return result
}

export async function getCanon(opts: { number: number }): Promise<string> {
  const { pages, total } = await loadIndex()
  const n = opts.number
  if (!Number.isInteger(n) || n < 1 || n > total) {
    throw new CanonError(`Canon number must be an integer between 1 and ${total}`)
  }
  const page = pageForCanon(pages, n)
  if (!page) throw new CanonError(`No Vatican page covers canon ${n}`)
  const parsed = await loadPage(page)
  const body = parsed.get(n)
  if (!body) throw new CanonError(`Canon ${n} was not found on the Vatican page (Cann. ${page.from}-${page.to})`)
  const book = BOOK_NAMES[page.lib] ? `Book ${page.lib} — ${BOOK_NAMES[page.lib]}` : `Book ${page.lib}`
  const lines = [`Canon ${n} — Code of Canon Law (1983)`, book, `Section: ${page.title}`, `Source: ${page.url}`, "", `Can. ${n} ${body}`]
  return lines.join("\n")
}

export async function getCanons(opts: { from: number; to: number }): Promise<string> {
  const { pages, total } = await loadIndex()
  const from = opts.from
  const to = opts.to
  if (!Number.isInteger(from) || !Number.isInteger(to)) throw new CanonError("from and to must be integers")
  if (from > to) throw new CanonError("from must be less than or equal to to")
  if (to - from + 1 > MAX_RANGE) throw new CanonError(`A single call can read at most ${MAX_RANGE} canons (asked for ${to - from + 1})`)
  for (const [name, value] of [
    ["from", from],
    ["to", to],
  ] as const) {
    if (value < 1 || value > total) {
      throw new CanonError(`${name} must be an integer between 1 and ${total}`)
    }
  }
  const canons = await readCanons(pages, from, to)
  const sources = [...new Set(pages.filter((p) => p.to >= from && p.from <= to).map((p) => p.url))]
  const lines = [`Canons ${from}-${to} (${to - from + 1} canons) — Code of Canon Law (1983)`, `Source: ${sources.join("\n        ")}`, ""]
  for (let n = from; n <= to; n += 1) {
    lines.push(`Can. ${n} ${canons.get(n)}`, "")
  }
  let out = lines.join("\n").trim()
  if (out.length > MAX_TEXT) out = `${out.slice(0, MAX_TEXT)}\n\n… [truncated: ${out.length} characters total; read a smaller range]`
  return out
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = next
      next += 1
      if (i >= items.length) return
      results[i] = await fn(items[i])
    }
  })
  await Promise.all(workers)
  return results
}

function makeSnippet(text: string, queryLower: string, tokens: string[]): string {
  const flat = text.replace(/\s+/g, " ").trim()
  const lower = flat.toLowerCase()
  let idx = lower.indexOf(queryLower)
  if (idx < 0) {
    for (const token of tokens) {
      const pos = lower.indexOf(token)
      if (pos >= 0 && (idx < 0 || pos < idx)) idx = pos
    }
  }
  if (idx < 0) idx = 0
  const start = Math.max(0, idx - 90)
  const end = Math.min(flat.length, idx + 220)
  const piece = flat.slice(start, end).trim()
  return `${start > 0 ? "…" : ""}${piece}${end < flat.length ? "…" : ""}`
}

export async function searchCanonLaw(opts: { query: string; book?: number; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 80) throw new CanonError("query must be 2 to 80 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new CanonError("limit must be between 1 and 20")
  const { pages, total } = await loadIndex()
  const books = [...new Set(pages.map((p) => p.lib))].sort((a, b) => a - b)
  let selected = pages
  let scope = "the whole Code of Canon Law"
  if (opts.book !== undefined) {
    if (!books.includes(opts.book)) {
      throw new CanonError(`Book ${opts.book} is not in the Code (books ${books[0]}-${books[books.length - 1]})`)
    }
    selected = pages.filter((p) => p.lib === opts.book)
    scope = `Book ${opts.book}${BOOK_NAMES[opts.book] ? ` (${BOOK_NAMES[opts.book]})` : ""}`
  }
  const parsedPages = await mapLimit(selected, 6, async (page) => ({ page, canons: await loadPage(page) }))
  const queryLower = query.toLowerCase()
  const tokens = queryLower.split(" ").filter(Boolean)
  const hits: Array<{ n: number; book: number; text: string; rank: number }> = []
  let searched = 0
  for (const { page, canons } of parsedPages) {
    const nums = [...canons.keys()].sort((a, b) => a - b)
    for (const n of nums) {
      const text = canons.get(n) ?? ""
      const lower = text.toLowerCase()
      if (!tokens.every((t) => lower.includes(t))) continue
      searched += 1
      hits.push({ n, book: page.lib, text, rank: lower.includes(queryLower) ? 0 : 1 })
    }
  }
  if (hits.length === 0) {
    return `No canons matched "${query}" in ${scope}.\nTry a shorter or more general word, or omit book to search all ${total} canons.`
  }
  hits.sort((a, b) => a.rank - b.rank || a.n - b.n)
  const shown = hits.slice(0, limit)
  const lines = [
    `Matches for "${query}" in ${scope} — showing ${shown.length} of ${hits.length} (${searched} matching canons in scope)`,
    "",
  ]
  for (const hit of shown) {
    const book = BOOK_NAMES[hit.book] ? `Book ${hit.book}, ${BOOK_NAMES[hit.book]}` : `Book ${hit.book}`
    lines.push(`- Can. ${hit.n} (${book}): "${makeSnippet(hit.text, queryLower, tokens)}"`)
  }
  lines.push("", "Read a canon in full with get_canon({ number }).")
  return lines.join("\n")
}
