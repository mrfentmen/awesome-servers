/**
 * Open Hymnal JSON — 300 traditional hymns (Watchman hymnal), MIT licensed.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Source: https://github.com/h1rdr3v2/open-hymnal-json
 */
const SOURCE = "https://raw.githubusercontent.com/h1rdr3v2/open-hymnal-json/main/hymns/watchman/hymns.json"

export class HymnalError extends Error {}

export interface HymnVerse {
  verse?: number
  content: string
  type?: string
}

export interface Hymn {
  id: number
  number: string
  title: string
  lyrics: HymnVerse[]
  category?: string
}

interface HymnalFile {
  version?: number
  lastUpdated?: string
  hymns: Hymn[]
}

let cache: Promise<HymnalFile> | null = null

export function resetCache(): void {
  cache = null
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(Math.trunc(value), min), max)
}

async function fetchHymns(): Promise<HymnalFile> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(SOURCE, {
      signal: ctrl.signal,
      headers: { "user-agent": "hymnal-mcp", accept: "application/json" },
    })
    if (!res.ok) throw new HymnalError(`Open Hymnal returned HTTP ${res.status}`)
    const data = (await res.json()) as HymnalFile
    if (!data || !Array.isArray(data.hymns)) throw new HymnalError("Open Hymnal returned unexpected data")
    return data
  } catch (e) {
    if (e instanceof HymnalError) throw e
    if ((e as Error).name === "AbortError") throw new HymnalError("Open Hymnal request timed out")
    throw new HymnalError(`Open Hymnal request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function load(): Promise<HymnalFile> {
  if (!cache) {
    cache = fetchHymns().catch((e) => {
      cache = null
      throw e
    })
  }
  return cache
}

function categoryMatches(hymn: Hymn, category?: string): boolean {
  if (!category) return true
  return (hymn.category ?? "").trim().toLowerCase() === category.trim().toLowerCase()
}

function categoryCounts(hymns: Hymn[]): Array<[string, number]> {
  const counts = new Map<string, number>()
  for (const hymn of hymns) {
    const key = (hymn.category ?? "Uncategorized").trim() || "Uncategorized"
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
}

function sectionLabel(part: HymnVerse): string {
  const type = (part.type ?? "verse").toLowerCase()
  if (type === "chorus") return "Chorus"
  if (type === "verse") return part.verse !== undefined ? `Verse ${part.verse}` : "Verse"
  return type.charAt(0).toUpperCase() + type.slice(1)
}

export function formatHymn(h: Hymn): string {
  const lines = [`Hymn ${h.number} — ${h.title}`]
  if (h.category) lines.push(`Category: ${h.category}`)
  lines.push("")
  for (const part of h.lyrics ?? []) {
    lines.push(`[${sectionLabel(part)}]`)
    lines.push((part.content ?? "").trim())
    lines.push("")
  }
  return lines.join("\n").trim()
}

export async function listHymns(opts: { category?: string; limit?: number; offset?: number }): Promise<string> {
  const { hymns, lastUpdated } = await load()
  const limit = clamp(opts.limit ?? 50, 1, 300)
  const offset = Math.max(Math.trunc(opts.offset ?? 0), 0)
  const filtered = hymns.filter((h) => categoryMatches(h, opts.category))
  if (filtered.length === 0) {
    return `No hymns in category "${opts.category}". Categories: ${categoryCounts(hymns).map(([c]) => c).join(", ")}`
  }
  const slice = filtered.slice(offset, offset + limit)
  if (slice.length === 0) return `No hymns at offset ${offset} (total ${filtered.length}${opts.category ? ` in ${opts.category}` : ""}).`
  const header = [
    `Hymns${opts.category ? ` in ${opts.category}` : ""} — showing ${offset + 1}–${offset + slice.length} of ${filtered.length}` +
      (lastUpdated ? ` (Open Hymnal updated ${lastUpdated})` : ""),
    "",
  ]
  const lines = slice.map((h, i) => `${offset + i + 1}. Hymn ${h.number} — ${h.title}${h.category ? ` [${h.category}]` : ""}`)
  if (offset + slice.length < filtered.length) {
    lines.push("", `More available: call again with offset=${offset + slice.length}.`)
  }
  return [...header, ...lines].join("\n")
}

export async function searchHymns(opts: { query: string; category?: string; limit?: number }): Promise<string> {
  const q = opts.query.trim().toLowerCase()
  if (q.length < 2) throw new HymnalError("query must be at least 2 characters")
  const { hymns } = await load()
  const limit = clamp(opts.limit ?? 10, 1, 50)
  const hits: Array<{ hymn: Hymn; snippet: string; score: number }> = []

  for (const hymn of hymns) {
    if (!categoryMatches(hymn, opts.category)) continue
    const title = hymn.title.toLowerCase()
    let score = 0
    if (title === q) score = 3
    else if (title.includes(q)) score = 2

    let snippet = ""
    for (const part of hymn.lyrics ?? []) {
      const content = part.content ?? ""
      const idx = content.toLowerCase().indexOf(q)
      if (idx < 0) continue
      score = Math.max(score, 1)
      const start = Math.max(0, idx - 40)
      const end = Math.min(content.length, idx + q.length + 70)
      snippet = `${start > 0 ? "…" : ""}${content.slice(start, end).replace(/\s+/g, " ").trim()}${end < content.length ? "…" : ""}`
      if (score >= 2) break
    }
    if (score === 0 && (hymn.category ?? "").toLowerCase().includes(q)) {
      score = 1
      snippet = `category: ${hymn.category}`
    }
    if (score === 0) continue
    if (!snippet) {
      const first = (hymn.lyrics?.[0]?.content ?? "").replace(/\s+/g, " ").trim()
      snippet = `${first.slice(0, 100)}${first.length > 100 ? "…" : ""}`
    }
    hits.push({ hymn, snippet, score })
  }

  hits.sort((a, b) => b.score - a.score || a.hymn.title.localeCompare(b.hymn.title))
  if (hits.length === 0) {
    return `No hymns match "${opts.query}"${opts.category ? ` in category ${opts.category}` : ""}.`
  }
  const shown = hits.slice(0, limit)
  const lines = [`Hymns matching "${opts.query}" — ${hits.length} found`, ""]
  shown.forEach((hit, i) => {
    lines.push(`${i + 1}. Hymn ${hit.hymn.number} — ${hit.hymn.title}${hit.hymn.category ? ` (${hit.hymn.category})` : ""}`)
    lines.push(`   ${hit.snippet}`)
  })
  if (hits.length > shown.length) {
    lines.push("", `Showing ${shown.length} of ${hits.length}. Raise limit or narrow with category.`)
  }
  return lines.join("\n")
}

export async function getHymn(ref: string): Promise<string> {
  const cleaned = ref.trim()
  if (!cleaned) throw new HymnalError("Provide a hymn number or title")
  const { hymns } = await load()
  let hymn: Hymn | undefined

  if (/^\d+$/.test(cleaned)) {
    hymn = hymns.find((h) => String(h.number).trim() === cleaned) ?? hymns.find((h) => String(h.id) === cleaned)
  }
  if (!hymn) {
    const q = cleaned.toLowerCase()
    const matches = hymns.filter((h) => h.title.toLowerCase().includes(q))
    hymn = matches.find((h) => h.title.toLowerCase() === q) ?? matches[0]
  }
  if (!hymn) throw new HymnalError(`No hymn found for "${ref}". Try search_hymns or list_hymns.`)
  return formatHymn(hymn)
}

export async function randomHymn(category?: string): Promise<string> {
  const { hymns } = await load()
  const pool = hymns.filter((h) => categoryMatches(h, category))
  if (pool.length === 0) {
    return `No hymns in category "${category}". Categories: ${categoryCounts(hymns).map(([c]) => c).join(", ")}`
  }
  const pick = pool[Math.floor(Math.random() * pool.length)]
  return `Random pick\n\n${formatHymn(pick)}`
}

export async function listHymnCategories(): Promise<string> {
  const { hymns } = await load()
  const counts = categoryCounts(hymns)
  const lines = [`Hymn categories — ${counts.length} categories, ${hymns.length} hymns`, ""]
  counts.forEach(([name, count], i) => lines.push(`${i + 1}. ${name} (${count})`))
  return lines.join("\n")
}

export async function hymnOfTheDay(date?: string): Promise<string> {
  let dayNumber: number
  let label: string
  if (date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
    if (!m) throw new HymnalError("date must be YYYY-MM-DD")
    const y = Number(m[1])
    const mo = Number(m[2])
    const d = Number(m[3])
    const ms = Date.UTC(y, mo - 1, d)
    const check = new Date(ms)
    if (Number.isNaN(ms) || check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
      throw new HymnalError("date is not a real calendar day")
    }
    dayNumber = Math.floor(ms / 86400000)
    label = date.trim()
  } else {
    const now = new Date()
    dayNumber = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000)
    label = now.toISOString().slice(0, 10)
  }
  const { hymns } = await load()
  const pick = hymns[((dayNumber % hymns.length) + hymns.length) % hymns.length]
  return `Hymn of the day for ${label}\n\n${formatHymn(pick)}`
}
