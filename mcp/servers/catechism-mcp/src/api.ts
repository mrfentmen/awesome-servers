/**
 * Catechism of the Catholic Church — English text from the Vatican archive
 * (IntraText edition). Keyless: no signup, no API key, no environment variables.
 *
 * Source: https://www.vatican.va/archive/ENG0015/_INDEX.HTM
 */
import { PAGES, TOTAL_PARAGRAPHS } from "./structure.js"

const BASE = "https://www.vatican.va/archive/ENG0015/"
const SOURCE = "Vatican archive"
const INDEX_PAGE = "_INDEX.HTM"

export class CatechismError extends Error {}

interface TocEntry {
  page: string
  title: string
  start?: number
  end?: number
}

const pageCache = new Map<string, Map<number, string>>()
let tocPromise: Promise<TocEntry[]> | null = null
let allPromise: Promise<Map<number, string>> | null = null

export function resetCache(): void {
  pageCache.clear()
  tocPromise = null
  allPromise = null
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
}

export function cleanHtml(html: string): string {
  let t = html.replace(/<sup[\s\S]*?<\/sup>/gi, "")
  t = t.replace(/<br\s*\/?>/gi, " @@ ")
  t = t.replace(/<[^>]+>/g, " ")
  t = decodeEntities(t)
  return t.replace(/\s+/g, " ").trim()
}

/**
 * Turn one Vatican archive page into a map of paragraph number -> text.
 * Paragraph numbers sit at the start of <p> blocks (or after a <br>), and one
 * page (__P79.HTM) puts the start of paragraph 2077 inside paragraph 2076's
 * block with the rest in the next blocks, so unnumbered continuation text is
 * joined onto the pending paragraph.
 */
export function parsePage(html: string): Map<number, string> {
  const out = new Map<number, string>()
  let pending: number | null = null
  const blockRe = /<p[^>]*>([\s\S]*?)<\/p>/gi
  let block: RegExpExecArray | null
  while ((block = blockRe.exec(html))) {
    const chunks = cleanHtml(block[1]).split("@@")
    for (const raw of chunks) {
      const chunk = raw.trim()
      if (!chunk) continue
      const m = /^(\d{1,4})\s+(.+)$/.exec(chunk)
      if (m) {
        const n = Number(m[1])
        if (n >= 1 && n <= TOTAL_PARAGRAPHS) {
          const text = m[2]
          const embedded = new RegExp(`\\s(${n + 1})\\s+(?=[A-Z"“(])`).exec(text)
          if (embedded) {
            out.set(n, text.slice(0, embedded.index).trim())
            pending = n + 1
            out.set(pending, text.slice(embedded.index + embedded[0].length).trim())
          } else {
            out.set(n, text.trim())
            pending = null
          }
          continue
        }
      }
      if (pending !== null) {
        out.set(pending, `${out.get(pending) ?? ""} ${chunk}`.trim())
      }
    }
  }
  return out
}

async function fetchHtml(page: string): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(BASE + page, {
      signal: ctrl.signal,
      headers: { "user-agent": "catechism-mcp", accept: "text/html" },
    })
    if (!res.ok) throw new CatechismError(`${SOURCE} responded HTTP ${res.status} for ${page}`)
    const buf = await res.arrayBuffer()
    return new TextDecoder("latin1").decode(buf)
  } catch (e) {
    if (e instanceof CatechismError) throw e
    if ((e as Error).name === "AbortError") throw new CatechismError(`${SOURCE} request timed out`)
    throw new CatechismError(`${SOURCE} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function loadPage(page: string): Promise<Map<number, string>> {
  const hit = pageCache.get(page)
  if (hit) return hit
  const html = await fetchHtml(page)
  const parsed = parsePage(html)
  pageCache.set(page, parsed)
  return parsed
}

function rangeForPage(page: string): [number, number] | undefined {
  const row = PAGES.find(([p]) => p === page)
  return row ? [row[1], row[2]] : undefined
}

async function loadToc(): Promise<TocEntry[]> {
  if (tocPromise) return tocPromise
  tocPromise = (async () => {
    const html = await fetchHtml(INDEX_PAGE)
    const entries: TocEntry[] = []
    const seen = new Set<string>()
    const re = /<a\s+href=(__P[0-9A-Za-z]+\.HTM)>([\s\S]*?)<\/a>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(html))) {
      const page = m[1]
      if (seen.has(page)) continue
      seen.add(page)
      const title = decodeEntities(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
      if (!title) continue
      const range = rangeForPage(page)
      entries.push({ page, title, start: range?.[0], end: range?.[1] })
    }
    return entries
  })().catch((e) => {
    tocPromise = null
    throw e
  })
  return tocPromise
}

async function buildAll(): Promise<Map<number, string>> {
  const out = new Map<number, string>()
  const queue = PAGES.map(([page]) => page)
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < queue.length) {
      const page = queue[next]
      next += 1
      const parsed = await loadPage(page)
      for (const [n, text] of parsed) out.set(n, text)
    }
  }
  await Promise.all(Array.from({ length: 10 }, () => worker()))
  return out
}

async function allParagraphs(): Promise<Map<number, string>> {
  if (allPromise) return allPromise
  allPromise = buildAll().catch((e) => {
    allPromise = null
    throw e
  })
  return allPromise
}

function validateNumber(n: number, label: string): number {
  if (!Number.isInteger(n) || n < 1 || n > TOTAL_PARAGRAPHS) {
    throw new CatechismError(`${label} must be an integer between 1 and ${TOTAL_PARAGRAPHS}`)
  }
  return n
}

function pageFor(number: number): string {
  const row = PAGES.find(([, a, b]) => number >= a && number <= b)
  if (!row) throw new CatechismError(`Paragraph ${number} is not in the Catechism (1-${TOTAL_PARAGRAPHS})`)
  return row[0]
}

async function sectionForPage(page: string): Promise<string> {
  try {
    const toc = await loadToc()
    return toc.find((e) => e.page === page)?.title ?? ""
  } catch {
    // the table of contents is optional for reading a paragraph
    return ""
  }
}

export async function getParagraph(opts: { number: number }): Promise<string> {
  const number = validateNumber(opts.number, "number")
  const page = pageFor(number)
  const parsed = await loadPage(page)
  const text = parsed.get(number)
  if (!text) throw new CatechismError(`Paragraph ${number} was not found on ${SOURCE} page ${page}`)
  const section = await sectionForPage(page)
  const header = `CCC ${number}${section ? ` — ${section}` : ""}`
  return `${header}\n\n${text}`
}

export async function getParagraphs(opts: { start: number; end: number }): Promise<string> {
  const start = validateNumber(opts.start, "start")
  const end = validateNumber(opts.end, "end")
  if (start > end) throw new CatechismError("start must be less than or equal to end")
  if (end - start + 1 > 50) throw new CatechismError("range is too large: ask for at most 50 paragraphs")
  const pages = PAGES.filter(([, a, b]) => b >= start && a <= end).map(([p]) => p)
  const maps = await Promise.all(pages.map((p) => loadPage(p)))
  const merged = new Map<number, string>()
  for (const map of maps) for (const [n, text] of map) merged.set(n, text)
  const blocks: string[] = []
  const missing: number[] = []
  for (let n = start; n <= end; n += 1) {
    const text = merged.get(n)
    if (text) blocks.push(`${n}. ${text}`)
    else missing.push(n)
  }
  if (!blocks.length) throw new CatechismError(`No paragraphs found for ${start}-${end} on ${SOURCE}`)
  const lines = [`CCC paragraphs ${start}–${end} (${blocks.length})`, "", blocks.join("\n\n")]
  if (missing.length) lines.push("", `Not found on the archive pages: ${missing.join(", ")}`)
  return lines.join("\n")
}

export async function searchCatechism(opts: { query: string; limit?: number }): Promise<string> {
  const query = opts.query.replace(/\s+/g, " ").trim()
  if (query.length < 2) throw new CatechismError("query must be at least 2 characters")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
    throw new CatechismError("limit must be between 1 and 25")
  }
  const all = await allParagraphs()
  const needle = query.toLowerCase()
  const hits: Array<{ number: number; text: string; score: number }> = []
  for (const [number, text] of all) {
    const lower = text.toLowerCase()
    let idx = lower.indexOf(needle)
    if (idx < 0) continue
    let count = 0
    let pos = idx
    while (pos >= 0) {
      count += 1
      pos = lower.indexOf(needle, pos + needle.length)
    }
    hits.push({ number, text, score: count })
  }
  if (!hits.length) return `No Catechism paragraphs match "${query}".`
  hits.sort((a, b) => b.score - a.score || a.number - b.number)
  const shown = hits.slice(0, limit)
  const lines = [`Catechism search — "${query}" — ${hits.length} matches`, ""]
  for (const hit of shown) {
    const lower = hit.text.toLowerCase()
    const idx = lower.indexOf(needle)
    const from = Math.max(0, idx - 60)
    const to = Math.min(hit.text.length, idx + query.length + 90)
    const snippet = `${from > 0 ? "…" : ""}${hit.text.slice(from, to).trim()}${to < hit.text.length ? "…" : ""}`
    lines.push(`- CCC ${hit.number}: ${snippet}`)
  }
  if (hits.length > shown.length) {
    lines.push("", `Showing ${shown.length} of ${hits.length}. Raise limit or use a narrower phrase.`)
  }
  return lines.join("\n")
}

export async function listSections(opts: { query?: string; limit?: number }): Promise<string> {
  const limit = opts.limit ?? 30
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new CatechismError("limit must be between 1 and 100")
  }
  const toc = await loadToc()
  const q = (opts.query ?? "").replace(/\s+/g, " ").trim().toLowerCase()
  const filtered = q ? toc.filter((e) => e.title.toLowerCase().includes(q)) : toc
  if (!filtered.length) return `No Catechism sections match "${opts.query}".`
  const shown = filtered.slice(0, limit)
  const lines = [
    `Catechism sections — ${filtered.length}${q ? ` matching "${opts.query}"` : ""} (of ${toc.length} entries)`,
    "",
  ]
  shown.forEach((e, i) => {
    const range = e.start !== undefined && e.end !== undefined ? ` — CCC ${e.start}–${e.end}` : " — front matter"
    lines.push(`${i + 1}. ${e.title}${range}`)
  })
  if (filtered.length > shown.length) {
    lines.push("", `Showing ${shown.length} of ${filtered.length}. Add a query or raise limit.`)
  }
  return lines.join("\n")
}

export async function getSection(opts: { title: string }): Promise<string> {
  const q = opts.title.replace(/\s+/g, " ").trim()
  if (q.length < 2) throw new CatechismError("title must be at least 2 characters")
  const toc = await loadToc()
  const lower = q.toLowerCase()
  const exact = toc.find((e) => e.title.toLowerCase() === lower)
  const matches = exact ? [exact] : toc.filter((e) => e.title.toLowerCase().includes(lower))
  if (!matches.length) throw new CatechismError(`No Catechism section matches "${opts.title}". Try list_sections.`)
  if (matches.length > 1) {
    const lines = [`Multiple Catechism sections match "${opts.title}" — use a fuller title:`, ""]
    for (const e of matches.slice(0, 10)) {
      const range = e.start !== undefined && e.end !== undefined ? ` (CCC ${e.start}–${e.end})` : " (front matter)"
      lines.push(`- ${e.title}${range}`)
    }
    if (matches.length > 10) lines.push("", `Showing 10 of ${matches.length} matches.`)
    return lines.join("\n")
  }
  const entry = matches[0]
  const parsed = await loadPage(entry.page)
  const rows = [...parsed.entries()].sort((a, b) => a[0] - b[0])
  if (!rows.length) {
    return `${entry.title}\n\nThis page of the archive has no numbered paragraphs (it is a title or index page). Use list_sections to find the next section with a paragraph range, then get_paragraphs.`
  }
  const shown = rows.slice(0, 50)
  const lines = [`CCC section — ${entry.title}`, "", shown.map(([n, text]) => `${n}. ${text}`).join("\n\n")]
  if (rows.length > shown.length) {
    lines.push("", `Showing ${shown.length} of ${rows.length} paragraphs on this page.`)
  }
  return lines.join("\n")
}
