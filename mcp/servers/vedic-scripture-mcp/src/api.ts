/**
 * Hindu scripture — two keyless public APIs. No signup, no API key, no env vars.
 *
 * vedicscriptures.github.io:
 *   /bhagavad-gita/            18 chapter records (names, meanings, summaries, verse counts)
 *   /bhagavad-gita/:ch/:v/     one verse: slok, iast, transliteration, translator objects (siva, purohit, san, adi, gambir, prabhu)
 *   /upanishads/               108 Upanishads (id, title, name, veda, mantra_count)
 *   /upanishads/:work/         one Upanishad's details
 *   /upanishads/:work/:n/      one mantra (text, iast)
 *
 * api.urantia.dev:
 *   /scriptures/rig-veda              The Hymns of the Rigveda (Griffith, 1896), 10 books
 *   /scriptures/rig-veda/:book.:hymn  one hymn
 *   /works/search?q=&work=            search rig-veda, bhagavad-gita or upanishads
 */
const VEDIC_BASE = "https://vedicscriptures.github.io"
const URANTIA_BASE = "https://api.urantia.dev"
const UA = "awesome-servers-mcp/1.0 (vedic-scripture-mcp)"
const MAX_TEXT = 18000
const RIG_HYMN_COUNTS = [191, 43, 62, 58, 87, 75, 104, 103, 114, 191]
const TRANSLATION_KEYS = ["siva", "purohit", "san", "adi", "gambir", "prabhu"]
const SEARCH_TARGETS: Record<string, { label: string; title: string }> = {
  "rig-veda": { label: "the Rig Veda", title: "The Hymns of the Rigveda" },
  "bhagavad-gita": { label: "the Bhagavad Gita", title: "The Bhagavad Gita" },
  upanishads: { label: "the Upanishads", title: "The Upanishads" },
}

export class VedicError extends Error {}

interface GitaChapterMeta {
  chapter_number: number
  verses_count: number
  name?: string
  translation?: string
  transliteration?: string
  meaning?: { en?: string }
  summary?: { en?: string }
}

interface UpanishadMeta {
  id: string
  title?: string
  name?: string
  veda?: string
  mantra_count?: number
  opening_invocation?: string
  closing_invocation?: string
}

interface RigDivision {
  division: number
  title?: string | null
  firstRef?: string
  lastRef?: string
  passageCount?: number
}

interface RigMeta {
  title?: string
  translator?: string
  year?: number
  passageCount?: number
  divisions?: RigDivision[]
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function inlineText(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

function blockText(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function cap(text: string, note: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; ${note}]`
}

async function getJson(url: string, service: string): Promise<unknown> {
  const hit = cache.get(url)
  if (hit !== undefined) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new VedicError(`${service} responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new VedicError(`${service} returned invalid JSON`)
    }
    if (data === null || data === undefined) throw new VedicError(`${service} returned an empty reply`)
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof VedicError) throw e
    if ((e as Error).name === "AbortError") throw new VedicError(`${service} request timed out`)
    throw new VedicError(`${service} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function loadGitaChapters(): Promise<GitaChapterMeta[]> {
  const data = await getJson(`${VEDIC_BASE}/bhagavad-gita/`, "vedicscriptures.github.io")
  if (!Array.isArray(data) || data.length === 0) {
    throw new VedicError("vedicscriptures.github.io returned no Bhagavad Gita chapter list")
  }
  return data as GitaChapterMeta[]
}

export async function listGitaChapters(): Promise<string> {
  const chapters = await loadGitaChapters()
  const total = chapters.reduce((sum, c) => sum + (c.verses_count ?? 0), 0)
  const lines = [`Bhagavad Gita — ${chapters.length} chapters, ${total} verses`, ""]
  for (const c of chapters) {
    const meaning = c.meaning?.en ? ` (${inlineText(c.meaning.en)})` : ""
    lines.push(`${c.chapter_number}. ${inlineText(c.translation) || `Chapter ${c.chapter_number}`}${meaning} — ${c.verses_count} verses`)
  }
  lines.push("", "Read a chapter summary with get_gita_chapter({ chapter }), or a verse with get_gita_verse({ chapter, verse }).")
  return lines.join("\n")
}

export async function getGitaChapter(opts: { chapter: number }): Promise<string> {
  const n = opts.chapter
  if (!Number.isInteger(n) || n < 1 || n > 18) throw new VedicError("chapter must be an integer between 1 and 18")
  const chapters = await loadGitaChapters()
  const c = chapters.find((x) => x.chapter_number === n)
  if (!c) throw new VedicError(`Chapter ${n} is not in the Bhagavad Gita chapter list`)
  const meaning = c.meaning?.en ? ` (${inlineText(c.meaning.en)})` : ""
  const lines = [`# Chapter ${n}: ${inlineText(c.translation) || `Chapter ${n}`}${meaning}`]
  const info: string[] = [`${c.verses_count} verses`]
  if (c.name) info.push(`Sanskrit: ${inlineText(c.name)}`)
  if (c.transliteration) info.push(`IAST: ${inlineText(c.transliteration)}`)
  lines.push(info.join(" · "), "")
  const summary = blockText(c.summary?.en)
  if (summary) lines.push("Summary (English):", summary, "")
  lines.push(`Source: ${VEDIC_BASE}/bhagavad-gita/`, "", `Read a verse with get_gita_verse({ chapter: ${n}, verse: 1 }).`)
  return cap(lines.join("\n"), "read the chapter summary only")
}

export async function getGitaVerse(opts: { chapter: number; verse: number }): Promise<string> {
  const { chapter, verse } = opts
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 18) throw new VedicError("chapter must be an integer between 1 and 18")
  if (!Number.isInteger(verse) || verse < 1) throw new VedicError("verse must be a positive integer")
  const chapters = await loadGitaChapters()
  const ch = chapters.find((x) => x.chapter_number === chapter)
  if (!ch) throw new VedicError(`Chapter ${chapter} is not in the Bhagavad Gita chapter list`)
  if (verse > ch.verses_count) {
    throw new VedicError(`verse must be an integer between 1 and ${ch.verses_count} for chapter ${chapter}`)
  }
  const url = `${VEDIC_BASE}/bhagavad-gita/${chapter}/${verse}/`
  const data = await getJson(url, "vedicscriptures.github.io")
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new VedicError(`vedicscriptures.github.io has no text for Bhagavad Gita ${chapter}:${verse}`)
  }
  const v = data as Record<string, unknown>
  const slok = blockText(v.slok)
  if (!slok) throw new VedicError(`vedicscriptures.github.io has no Sanskrit text for Bhagavad Gita ${chapter}:${verse}`)
  const lines = [`Bhagavad Gita ${chapter}:${verse} — Chapter ${chapter}: ${inlineText(ch.translation) || `Chapter ${chapter}`}`, ""]
  const speaker = inlineText(v.speaker)
  if (speaker) lines.push(`Speaker: ${speaker}`, "")
  lines.push("Sanskrit:", slok, "")
  const iast = blockText(v.iast) || blockText(v.transliteration)
  if (iast) lines.push("IAST:", iast, "")
  const translations: string[] = []
  for (const key of TRANSLATION_KEYS) {
    const block = v[key]
    if (!block || typeof block !== "object") continue
    const b = block as { author?: unknown; et?: unknown }
    const et = inlineText(b.et)
    if (!et) continue
    translations.push(`- ${inlineText(b.author) || key}: ${et}`)
  }
  if (translations.length) lines.push("English translations:", ...translations, "")
  else lines.push("English translations: (none listed for this verse)", "")
  lines.push(`Source: ${url}`)
  return cap(lines.join("\n"), "read one verse per call")
}

async function loadUpanishadList(): Promise<UpanishadMeta[]> {
  const data = await getJson(`${VEDIC_BASE}/upanishads/`, "vedicscriptures.github.io")
  if (!Array.isArray(data) || data.length === 0) {
    throw new VedicError("vedicscriptures.github.io returned no Upanishad list")
  }
  return data as UpanishadMeta[]
}

function findUpanishad(list: UpanishadMeta[], rawWork: string): UpanishadMeta {
  const id = (rawWork ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-")
  const found = list.find((u) => (u.id ?? "").toLowerCase() === id)
  if (found) return found
  const close = list
    .filter((u) => {
      const uid = (u.id ?? "").toLowerCase()
      const title = (u.title ?? "").toLowerCase()
      return id.length >= 2 && (uid.includes(id) || title.includes(id))
    })
    .slice(0, 5)
    .map((u) => u.id)
  const hint = close.length ? `\nClose matches: ${close.join(", ")}` : "\nUse list_upanishads to see all 108 ids."
  throw new VedicError(`Unknown Upanishad "${rawWork}".${hint}`)
}

export async function listUpanishads(): Promise<string> {
  const list = await loadUpanishadList()
  const lines = [`Upanishads — ${list.length} works`, ""]
  for (const u of list) {
    const count = typeof u.mantra_count === "number" ? ` (${u.mantra_count} mantras)` : ""
    lines.push(`- ${u.id} — ${u.title ?? u.id}${count}`)
  }
  lines.push("", 'Read details with get_upanishad({ work: "isha" }), or one mantra with get_upanishad({ work: "isha", mantra: 1 }).')
  return cap(lines.join("\n"), "use get_upanishad for one work")
}

export async function getUpanishad(opts: { work: string; mantra?: number }): Promise<string> {
  const raw = (opts.work ?? "").trim()
  if (raw.length < 1 || raw.length > 60) throw new VedicError("work must be 1 to 60 characters")
  const list = await loadUpanishadList()
  const u = findUpanishad(list, raw)
  const id = u.id
  if (opts.mantra === undefined) {
    const url = `${VEDIC_BASE}/upanishads/${encodeURIComponent(id)}/`
    const data = await getJson(url, "vedicscriptures.github.io")
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new VedicError(`vedicscriptures.github.io returned no details for ${id}`)
    }
    const meta = data as UpanishadMeta
    const title = meta.title ?? u.title ?? id
    const lines = [`# ${title}${meta.name ? ` (${meta.name})` : ""}`]
    const info: string[] = [`Id: ${id}`]
    if (meta.veda) info.push(`Veda: ${meta.veda}`)
    if (typeof (meta.mantra_count ?? u.mantra_count) === "number") info.push(`${meta.mantra_count ?? u.mantra_count} mantras`)
    lines.push(info.join(" · "), "", `Source: ${url}`, "")
    const opening = blockText(meta.opening_invocation)
    if (opening) lines.push("Opening invocation:", opening, "")
    lines.push(`Read a mantra with get_upanishad({ work: "${id}", mantra: 1 }).`)
    return cap(lines.join("\n"), "read the work details only")
  }
  const mantra = opts.mantra
  const count = typeof u.mantra_count === "number" ? u.mantra_count : undefined
  if (!Number.isInteger(mantra) || mantra < 1 || (count !== undefined && mantra > count)) {
    throw new VedicError(`mantra must be an integer between 1 and ${count ?? "?"} for ${id}`)
  }
  const url = `${VEDIC_BASE}/upanishads/${encodeURIComponent(id)}/${mantra}/`
  const data = await getJson(url, "vedicscriptures.github.io")
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new VedicError(`vedicscriptures.github.io returned no text for ${id} mantra ${mantra}`)
  }
  const row = data as { text?: unknown; iast?: unknown }
  const text = blockText(row.text)
  const iast = blockText(row.iast)
  if (!text && !iast) throw new VedicError(`vedicscriptures.github.io returned empty text for ${id} mantra ${mantra}`)
  const lines = [`${u.title ?? id} — Mantra ${mantra}`, `Source: ${url}`, ""]
  if (text) lines.push("Sanskrit:", text, "")
  if (iast) lines.push("IAST:", iast, "")
  return cap(lines.join("\n"), "read one mantra per call")
}

async function loadRigMeta(): Promise<RigMeta> {
  const data = await getJson(`${URANTIA_BASE}/scriptures/rig-veda`, "urantia.dev")
  const meta = (data as { data?: RigMeta })?.data
  if (!meta || !Array.isArray(meta.divisions) || meta.divisions.length < 10) {
    throw new VedicError("urantia.dev returned no Rig Veda metadata")
  }
  return meta
}

export async function readRigVeda(opts: { book?: number; hymn?: number }): Promise<string> {
  const meta = await loadRigMeta()
  const bookName = meta.title ?? "The Hymns of the Rigveda"
  const credit = `${meta.translator ?? "Ralph T. H. Griffith"} (${meta.year ?? 1896})`
  const divisions = meta.divisions ?? []
  if (opts.book === undefined) {
    if (opts.hymn !== undefined) {
      throw new VedicError("Give a book (1-10) together with the hymn number, or omit both to list the books.")
    }
    const lines = [`${bookName} — ${credit}`, `${divisions.length} books · ${meta.passageCount ?? "?"} verses`, ""]
    for (const d of divisions) {
      const max = RIG_HYMN_COUNTS[d.division - 1]
      const parts = [`${max} hymns`]
      if (d.firstRef && d.lastRef) parts.push(`${d.firstRef} to ${d.lastRef}`)
      if (typeof d.passageCount === "number") parts.push(`${d.passageCount} verses`)
      lines.push(`- Book ${d.division}${d.title ? `: ${d.title}` : ""} — ${parts.join(" · ")}`)
    }
    lines.push("", "Read a hymn with read_rig_veda({ book: 1, hymn: 1 }).")
    return lines.join("\n")
  }
  const book = opts.book
  if (!Number.isInteger(book) || book < 1 || book > 10) throw new VedicError("book must be an integer between 1 and 10")
  const division = divisions.find((d) => d.division === book) ?? divisions[book - 1]
  const maxHymns = RIG_HYMN_COUNTS[book - 1]
  const bookTitle = division?.title ? `Book ${book}: ${division.title}` : `Book ${book}`
  if (opts.hymn === undefined) {
    const extra: string[] = []
    if (division?.firstRef && division?.lastRef) extra.push(`${division.firstRef} to ${division.lastRef}`)
    extra.push(`${maxHymns} hymns`)
    if (typeof division?.passageCount === "number") extra.push(`${division.passageCount} verses`)
    return [
      `${bookName} — ${bookTitle}`,
      `${credit} · ${extra.join(" · ")}`,
      "",
      `Read a hymn with read_rig_veda({ book: ${book}, hymn: 1 }).`,
    ].join("\n")
  }
  const hymn = opts.hymn
  if (!Number.isInteger(hymn) || hymn < 1 || hymn > maxHymns) {
    throw new VedicError(`hymn must be an integer between 1 and ${maxHymns} for book ${book}`)
  }
  const url = `${URANTIA_BASE}/scriptures/rig-veda/${book}.${hymn}`
  const data = await getJson(url, "urantia.dev")
  const body = (data as { data?: { passages?: Array<{ ref?: string; text?: string }> } })?.data
  const passages = body?.passages ?? []
  if (!passages.length) throw new VedicError(`urantia.dev returned no text for Rig Veda ${book}.${hymn}`)
  const lines = [`# ${bookName} — ${bookTitle}, Hymn ${hymn}`, `Translation: ${credit}`, `Source: ${url}`, ""]
  for (const p of passages) lines.push(`${p.ref ?? ""} ${inlineText(p.text)}`.trim())
  return cap(lines.join("\n"), "read one hymn per call")
}

export async function searchScriptures(opts: { query: string; text?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 100) throw new VedicError("query must be 2 to 100 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new VedicError("limit must be between 1 and 20")
  let slugs: string[]
  if (opts.text === undefined) slugs = Object.keys(SEARCH_TARGETS)
  else if (Object.prototype.hasOwnProperty.call(SEARCH_TARGETS, opts.text)) slugs = [opts.text]
  else throw new VedicError(`text must be one of: ${Object.keys(SEARCH_TARGETS).join(", ")}`)
  const rows: Array<{ title: string; reference: string; text: string }> = []
  let total = 0
  for (const slug of slugs) {
    const params = new URLSearchParams({ q: query, work: slug, limit: String(limit), page: "1" })
    const data = await getJson(`${URANTIA_BASE}/works/search?${params.toString()}`, "urantia.dev")
    const list = (Array.isArray((data as { data?: unknown }).data) ? (data as { data: unknown[] }).data : []) as Array<{
      work?: { title?: string }
      reference?: string
      text?: string
    }>
    const meta = (data as { meta?: { total?: number } }).meta
    if (typeof meta?.total === "number") total += meta.total
    for (const row of list) {
      if (rows.length >= limit) break
      const body = inlineText(row.text)
      if (!body) continue
      rows.push({
        title: inlineText(row.work?.title) || SEARCH_TARGETS[slug].title,
        reference: row.reference ?? "",
        text: body,
      })
    }
  }
  const scope = slugs.length === 1 ? SEARCH_TARGETS[slugs[0]].label : "the Hindu scriptures (Rig Veda, Bhagavad Gita, Upanishads)"
  if (!rows.length) {
    return `No matches for "${query}" in ${scope}.\nTry another word or spelling, or pass text ("rig-veda", "bhagavad-gita" or "upanishads").`
  }
  const lines = [`Matches for "${query}" in ${scope} — showing ${rows.length}${total ? ` of ${total}` : ""}`, ""]
  for (const row of rows) {
    const snippet = row.text.length > 320 ? `${row.text.slice(0, 319)}…` : row.text
    lines.push(`- ${row.title}, ${row.reference}: "${snippet}"`)
  }
  lines.push("", "Search uses the urantia.dev editions: Rig Veda (Griffith, 1896) and the urantia.dev Bhagavad Gita and Upanishads translations.")
  return lines.join("\n")
}
