/**
 * Zoroastrian texts from avesta.org (Avesta.org — Zoroastrian Archives).
 * Keyless: no signup, no API key, no environment variables.
 *
 * English translations from the Sacred Books of the East (public domain):
 * Yasna and Visperad by L. H. Mills; Vendidad, Yashts, Khordeh Avesta and
 * fragments by James Darmesteter.
 */
const BASE = "https://avesta.org"
const UA = "awesome-servers-mcp/1.0 (zoroastrian-mcp)"

export class AvestaError extends Error {}

export type WorkMode = "yasna" | "visperad" | "vendidad" | "single" | "indexed"
export type WorkGroup = "Main texts" | "Yashts (Khordeh Avesta)" | "Khordeh Avesta" | "Fragments"

export interface Work {
  id: string
  title: string
  group: WorkGroup
  translator: string
  mode: WorkMode
  chapters: number[]
  page?: string
  pages?: Record<number, string>
  chapterNames?: Record<number, string>
  outline?: string
}

const DARMESTETER = "James Darmesteter (Sacred Books of the East, 1898)"
const MILLS = "L. H. Mills (Sacred Books of the East, 1887)"

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

export const GATHA_CHAPTERS = [28, 29, 30, 31, 32, 33, 34, 43, 44, 45, 46, 47, 48, 49, 50, 51, 53]

interface YashtSpec {
  id: string
  title: string
  file: string
  note: string
}

const YASHTS: YashtSpec[] = [
  { id: "aban_yasht", title: "Aban Yasht — Hymn to the Waters", file: "ka/yt5sbe.htm", note: "Hymn to the waters and to Ardvi Sura Anahita." },
  { id: "khwarshed_yasht", title: "Khwarshed Yasht — Hymn to the Sun", file: "ka/yt6sbe.htm", note: "Short hymn to the sun." },
  { id: "mah_yasht", title: "Mah Yasht — Hymn to the Moon", file: "ka/yt7sbe.htm", note: "Short hymn to the moon." },
  { id: "tishtar_yasht", title: "Tishtar Yasht — Hymn to Sirius", file: "ka/yt8sbe.htm", note: "Hymn to Tishtar (Sirius) and the rains." },
  { id: "gosh_yasht", title: "Gosh Yasht (Drvasp Yasht)", file: "ka/yt9sbe.htm", note: "Hymn to Gosh, the guardian of the ox and cattle." },
  { id: "mihr_yasht", title: "Mihr Yasht — Hymn to Mithra", file: "ka/yt10sbe.htm", note: "Long hymn to Mithra, lord of wide pastures, truth and covenants." },
  { id: "srosh_yasht", title: "Srosh Yasht Hadhokht", file: "ka/yt11sbe.htm", note: "Hymn to Srosh, the vigilant guardian." },
  { id: "rashn_yasht", title: "Rashn Yasht", file: "ka/yt12sbe.htm", note: "Hymn to Rashnu, the judge of the dead." },
  { id: "frawardin_yasht", title: "Frawardin Yasht — Hymn to the Guardian Angels", file: "ka/yt13sbe.htm", note: "Hymn to the fravashis, the guardian spirits." },
  { id: "warharan_yasht", title: "Warharan Yasht — Hymn to Victory", file: "ka/yt14sbe.htm", note: "Hymn to Verethragna, the spirit of victory." },
  { id: "ram_yasht", title: "Ram Yasht", file: "ka/yt15sbe.htm", note: "Hymn to Vayu and the good air." },
  { id: "den_yasht", title: "Den Yasht", file: "ka/yt16sbe.htm", note: "Hymn to Chista, religion and understanding." },
  { id: "ashi_yasht", title: "Ashi Yasht", file: "ka/yt17sbe.htm", note: "Hymn to Ashi, good fortune and reward." },
  { id: "ashtad_yasht", title: "Ashtad Yasht", file: "ka/yt18sbe.htm", note: "Short hymn to Ashtad, justice." },
  { id: "zamyad_yasht", title: "Zamyad Yasht — Hymn to the Earth", file: "ka/yt19sbe.htm", note: "Hymn to the earth and the kayanid glory." },
  { id: "vanant_yasht", title: "Vanant Yasht", file: "ka/yt21sbe.htm", note: "Short hymn to Vanant, the star." },
]

export const WORKS: Work[] = [
  {
    id: "yasna",
    title: "Yasna",
    group: "Main texts",
    translator: MILLS,
    mode: "yasna",
    page: "yasna/yasna.htm",
    chapters: range(0, 72),
    chapterNames: { 0: "Introduction" },
    outline:
      "Chapters 0–72 (0 = Introduction). The Gathas are chapters 28–34, 43–46, 47–50, 51 and 53. The Hom Yasht is chapters 9–11; the Zoroastrian Creed is chapter 12.",
  },
  {
    id: "gathas",
    title: "The Gathas (hymns of Zarathushtra)",
    group: "Main texts",
    translator: MILLS,
    mode: "yasna",
    page: "yasna/yasna.htm",
    chapters: GATHA_CHAPTERS,
    outline:
      "17 hymns in five groups: Ahunavaiti Gatha (chapters 28–34), Ushtavaiti Gatha (43–46), Spentamainyush Gatha (47–50), Vohu Xshathra Gatha (51), Vahishtoishti Gatha (53).",
  },
  {
    id: "visperad",
    title: "Visperad",
    group: "Main texts",
    translator: MILLS,
    mode: "visperad",
    page: "visperad/vrsbe.htm",
    chapters: range(1, 23),
    outline: "Liturgical supplement to the Yasna, chapters 1–23.",
  },
  {
    id: "vendidad",
    title: "Vendidad (Videvdad)",
    group: "Main texts",
    translator: DARMESTETER,
    mode: "vendidad",
    chapters: range(1, 22),
    outline: "The law against the demons: 22 fargards (chapters 1–22) on creation, purity, death and ritual.",
  },
  ...YASHTS.map(
    (y): Work => ({
      id: y.id,
      title: y.title,
      group: "Yashts (Khordeh Avesta)",
      translator: DARMESTETER,
      mode: "single",
      page: y.file,
      chapters: [1],
      outline: y.note,
    })
  ),
  {
    id: "siroza",
    title: "Siroza",
    group: "Khordeh Avesta",
    translator: DARMESTETER,
    mode: "indexed",
    pages: { 1: "ka/s1sbe.htm", 2: "ka/s2sbe.htm" },
    chapters: [1, 2],
    chapterNames: { 1: "Siroza 1", 2: "Siroza 2" },
    outline: "Dedications for the thirty days of the month (Siroza 1 and Siroza 2).",
  },
  {
    id: "afrinagan",
    title: "Afrinagans",
    group: "Khordeh Avesta",
    translator: DARMESTETER,
    mode: "indexed",
    pages: { 1: "ka/a1sbe.htm", 2: "ka/a2sbe.htm", 3: "ka/a3sbe.htm", 4: "ka/a4sbe.htm" },
    chapters: [1, 2, 3, 4],
    chapterNames: {
      1: "Afrinagan Dahman",
      2: "Afrinagan-i Gatha",
      3: "Afrinagan-i Gahambar",
      4: "Afrinagan-i Rapithwin",
    },
    outline: "Blessing prayers: 1 Dahman, 2 Afrinagan-i Gatha, 3 Afrinagan-i Gahambar, 4 Afrinagan-i Rapithwin.",
  },
  {
    id: "aogemadaeca",
    title: "Aogemadaeca (fragment)",
    group: "Fragments",
    translator: DARMESTETER,
    mode: "single",
    page: "fragment/aogsbe.htm",
    chapters: [1],
    outline: "A Pahlavi text on death, the soul and the afterlife, with its Avestan passages.",
  },
  {
    id: "hadhokht_nask",
    title: "Hadhokht Nask (fragment)",
    group: "Fragments",
    translator: DARMESTETER,
    mode: "single",
    page: "fragment/hsbe.htm",
    chapters: [1],
    outline: "Fragment on the fate of the soul after death.",
  },
  {
    id: "afrin_zartusht",
    title: "Afrin Paighambar Zartusht (fragment)",
    group: "Fragments",
    translator: DARMESTETER,
    mode: "single",
    page: "fragment/azsbe.htm",
    chapters: [1],
    outline: "Blessing of the prophet Zarathushtra.",
  },
]

const pageCache = new Map<string, Promise<string>>()
let glossaryCache: Promise<GlossaryEntry[]> | null = null

export function resetCache(): void {
  pageCache.clear()
  glossaryCache = null
}

async function fetchPage(path: string): Promise<string> {
  const cached = pageCache.get(path)
  if (cached) return cached
  const promise = (async () => {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 30000)
    try {
      const res = await fetch(`${BASE}/${path}`, {
        signal: ctrl.signal,
        headers: { "user-agent": UA, accept: "text/html" },
      })
      if (!res.ok) throw new AvestaError(`avesta.org returned HTTP ${res.status} for ${path}`)
      const buf = await res.arrayBuffer()
      const sniff = new TextDecoder("latin1").decode(buf.slice(0, 4000))
      const charset = /charset\s*=\s*["']?([\w-]+)/i.exec(sniff)?.[1]?.toLowerCase() ?? ""
      const decoder = charset === "iso-8859-1" || charset === "windows-1252" || charset === "latin1" ? new TextDecoder("windows-1252") : new TextDecoder("utf-8")
      const text = decoder.decode(buf)
      if (!text || text.length < 100) throw new AvestaError(`avesta.org returned an empty page for ${path}`)
      return text
    } catch (e) {
      if (e instanceof AvestaError) throw e
      if ((e as Error).name === "AbortError") throw new AvestaError(`avesta.org request timed out for ${path}`)
      throw new AvestaError(`avesta.org request failed for ${path}: ${(e as Error).message}`)
    } finally {
      clearTimeout(timer)
    }
  })().catch((e) => {
    pageCache.delete(path)
    throw e
  })
  pageCache.set(path, promise)
  return promise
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

/** Turn one of the avesta.org HTML pages into plain text, dropping footnotes, menus and scripts. */
export function htmlToText(input: string): string {
  let h = input
  h = h.replace(/<(script|style|head)[^>]*>[\s\S]*?<\/\1>/gi, " ")
  // Footnote cells: <TD CLASS="NOTE">...</TD>
  h = h.replace(/<t[dh][^>]*class\s*=\s*["']?NOTE["']?[^>]*>[\s\S]*?(?=<t[dh]|<\/tr|<\/table|$)/gi, " ")
  // Superscript footnote markers and links inside notes
  h = h.replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, "")
  // Navigation menus
  h = h.replace(/<div[^>]*id\s*=\s*["']?menu["']?[^>]*>[\s\S]*?<\/div>/gi, " ")
  h = h.replace(/<br\s*\/?>/gi, "\n")
  h = h.replace(/<\/?(p|div|tr|td|th|table|ul|ol|li|h[1-6]|blockquote|hr)[^>]*>/gi, "\n")
  h = h.replace(/<[^>]+>/g, " ")
  h = decodeEntities(h)
  h = h.replace(/\u00a0/g, " ")
  h = h.replace(/[ \t\f\v]+/g, " ")
  h = h.replace(/ *\n */g, "\n")
  h = h.replace(/\n{3,}/g, "\n\n")
  return h.trim()
}

/** Yasna page: one <H2 id=yN>N.</H2> heading per chapter (0..72). */
export function yasnaChapters(html: string): Map<number, string> {
  const out = new Map<number, string>()
  const heads: Array<{ n: number; start: number; end: number }> = []
  const re = /<h2[^>]*id\s*=\s*["']?y(\d+)["']?[^>]*>[\s\S]*?<\/h2>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) heads.push({ n: Number(m[1]), start: m.index, end: re.lastIndex })
  for (let i = 0; i < heads.length; i++) {
    const head = heads[i]
    const next = i + 1 < heads.length ? heads[i + 1].start : html.length
    out.set(head.n, htmlToText(html.slice(head.end, next)))
  }
  return out
}

/** Pages with one heading per chapter (Visperad-style), e.g. <H3>VISPERAD 21.</H3> */
export function headingChapters(html: string, pattern: RegExp): Map<number, string> {
  const out = new Map<number, string>()
  const heads: Array<{ n: number; start: number; end: number }> = []
  const re = /<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    const inner = m[2].replace(/<[^>]+>/g, " ")
    pattern.lastIndex = 0
    const pm = pattern.exec(inner)
    if (pm) heads.push({ n: Number(pm[1]), start: m.index, end: re.lastIndex })
  }
  for (let i = 0; i < heads.length; i++) {
    const head = heads[i]
    const next = i + 1 < heads.length ? heads[i + 1].start : html.length
    out.set(head.n, htmlToText(html.slice(head.end, next)))
  }
  return out
}

function stripPageChrome(html: string): string {
  let h = html.replace(/<(script|style|head)[^>]*>[\s\S]*?<\/\1>/gi, " ")
  h = h.replace(/<div[^>]*id\s*=\s*["']?menu["']?[^>]*>[\s\S]*?<\/div>/gi, " ")
  return h
}

/** Vendidad chapter page: one Fargard per page. */
export function vendidadChapter(html: string): string {
  let h = stripPageChrome(html)
  const head = /<h2[^>]*>[\s\S]*?<\/h2>/i.exec(h)
  if (head) h = h.slice(0, head.index) + h.slice(head.index + head[0].length)
  return htmlToText(h)
}

/** Single-page work (Yasht, fragment): drop the page title heading. */
export function singlePageText(html: string): string {
  let h = stripPageChrome(html)
  const first = /<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>/i.exec(h)
  if (first) h = h.slice(0, first.index) + h.slice(first.index + first[0].length)
  return htmlToText(h)
}

export function findWork(workId: string): Work {
  const key = workId.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const work = WORKS.find((w) => w.id === key)
  if (!work) throw new AvestaError(`Unknown work "${workId}". Use list_works to see available work ids.`)
  return work
}

export function compressRanges(nums: number[]): string {
  const sorted = [...nums].sort((a, b) => a - b)
  const parts: string[] = []
  let i = 0
  while (i < sorted.length) {
    let j = i
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++
    if (j - i >= 2) parts.push(`${sorted[i]}–${sorted[j]}`)
    else parts.push(...sorted.slice(i, j + 1).map(String))
    i = j + 1
  }
  return parts.join(", ")
}

export function listWorks(): string {
  const groups: WorkGroup[] = ["Main texts", "Yashts (Khordeh Avesta)", "Khordeh Avesta", "Fragments"]
  const lines = [`Zoroastrian texts on avesta.org — ${WORKS.length} works`, ""]
  for (const group of groups) {
    lines.push(group)
    for (const work of WORKS.filter((w) => w.group === group)) {
      const ch = work.mode === "single" ? "" : ` — chapters ${compressRanges(work.chapters)}`
      lines.push(`  ${work.id}${ch} — ${work.title}`)
    }
    lines.push("")
  }
  lines.push('Use get_text with a work id. Works with several chapters need a chapter number (e.g. work="yasna", chapter=28).')
  return lines.join("\n")
}

async function chapterText(work: Work, chapter: number): Promise<{ text: string; sourcePath: string }> {
  if (work.mode === "yasna") {
    const path = work.page ?? "yasna/yasna.htm"
    const text = yasnaChapters(await fetchPage(path)).get(chapter)
    if (!text) throw new AvestaError(`No text found for ${work.id} chapter ${chapter} on avesta.org.`)
    return { text, sourcePath: path }
  }
  if (work.mode === "visperad") {
    const path = work.page ?? "visperad/vrsbe.htm"
    const text = headingChapters(await fetchPage(path), /VISPERAD\s+(\d+)/i).get(chapter)
    if (!text) throw new AvestaError(`No text found for ${work.id} chapter ${chapter} on avesta.org.`)
    return { text, sourcePath: path }
  }
  if (work.mode === "vendidad") {
    const path = `vendidad/vd${chapter}sbe.htm`
    const text = vendidadChapter(await fetchPage(path))
    if (!text) throw new AvestaError(`No text found for ${work.id} chapter ${chapter} on avesta.org.`)
    return { text, sourcePath: path }
  }
  if (work.mode === "indexed") {
    const path = work.pages?.[chapter]
    if (!path) throw new AvestaError(`No page is mapped for ${work.id} chapter ${chapter}.`)
    const text = singlePageText(await fetchPage(path))
    if (!text) throw new AvestaError(`No text found for ${work.id} chapter ${chapter} on avesta.org.`)
    return { text, sourcePath: path }
  }
  const path = work.page
  if (!path) throw new AvestaError(`No page is mapped for ${work.id}.`)
  const text = singlePageText(await fetchPage(path))
  if (!text) throw new AvestaError(`No text found for ${work.id} on avesta.org.`)
  return { text, sourcePath: path }
}

const MAX_TEXT_CHARS = 30000

async function renderChapter(work: Work, chapter: number): Promise<string> {
  const { text, sourcePath } = await chapterText(work, chapter)
  const name = work.chapterNames?.[chapter]
  const heading = work.mode === "single" ? work.title : `${work.title} — chapter ${chapter}${name ? ` (${name})` : ""}`
  const body =
    text.length > MAX_TEXT_CHARS
      ? `${text.slice(0, MAX_TEXT_CHARS)}\n\n… [truncated: ${text.length} characters total; use search_scriptures to find passages]`
      : text
  return [`# ${heading}`, `Translation: ${work.translator}`, `Source: ${BASE}/${sourcePath}`, "", body].join("\n")
}

export async function getText(workId: string, chapter?: number): Promise<string> {
  const work = findWork(workId)
  if (chapter === undefined) {
    if (work.mode === "single") return renderChapter(work, work.chapters[0])
    const lines = [`${work.title} — ${work.translator}`, `Chapters: ${compressRanges(work.chapters)}`]
    if (work.outline) lines.push(work.outline)
    if (work.chapterNames) {
      lines.push("")
      for (const [n, nm] of Object.entries(work.chapterNames)) lines.push(`  ${n}: ${nm}`)
    }
    lines.push("", `Call get_text again with work="${work.id}" and a chapter number.`)
    return lines.join("\n")
  }
  if (!Number.isInteger(chapter) || !work.chapters.includes(chapter)) {
    throw new AvestaError(`Chapter ${chapter} is not in ${work.id}. Available chapters: ${compressRanges(work.chapters)}.`)
  }
  return renderChapter(work, chapter)
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const index = next++
      if (index >= items.length) return
      results[index] = await fn(items[index])
    }
  })
  await Promise.all(workers)
  return results
}

async function loadChaptersForSearch(work: Work): Promise<Array<{ chapter: number; text: string }>> {
  if (work.mode === "yasna") {
    const map = yasnaChapters(await fetchPage(work.page ?? "yasna/yasna.htm"))
    return work.chapters.filter((n) => map.has(n)).map((chapter) => ({ chapter, text: map.get(chapter) as string }))
  }
  if (work.mode === "visperad") {
    const map = headingChapters(await fetchPage(work.page ?? "visperad/vrsbe.htm"), /VISPERAD\s+(\d+)/i)
    return work.chapters.filter((n) => map.has(n)).map((chapter) => ({ chapter, text: map.get(chapter) as string }))
  }
  if (work.mode === "vendidad") {
    const texts = await mapLimit(work.chapters, 5, async (chapter) => ({
      chapter,
      text: vendidadChapter(await fetchPage(`vendidad/vd${chapter}sbe.htm`)),
    }))
    return texts
  }
  if (work.mode === "indexed") {
    const texts = await mapLimit(work.chapters, 3, async (chapter) => {
      const path = work.pages?.[chapter]
      return { chapter, text: path ? singlePageText(await fetchPage(path)) : "" }
    })
    return texts
  }
  const path = work.page
  return [{ chapter: 1, text: path ? singlePageText(await fetchPage(path)) : "" }]
}

export async function searchScriptures(opts: { query: string; work?: string; limit?: number }): Promise<string> {
  const q = opts.query.trim()
  if (q.length < 2 || q.length > 100) throw new AvestaError("query must be 2 to 100 characters")
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 5), 1), 20)
  const targets = opts.work ? [findWork(opts.work)] : ["yasna", "visperad", "vendidad"].map((id) => findWork(id))
  const ql = q.toLowerCase()
  const hits: Array<{ work: Work; chapter: number; snippet: string }> = []

  for (const work of targets) {
    if (hits.length >= limit) break
    const chapters = await loadChaptersForSearch(work)
    for (const { chapter, text } of chapters) {
      const idx = text.toLowerCase().indexOf(ql)
      if (idx < 0) continue
      const start = Math.max(0, idx - 70)
      const end = Math.min(text.length, idx + q.length + 90)
      const snippet = `${start > 0 ? "…" : ""}${text.slice(start, end).replace(/\s+/g, " ").trim()}${end < text.length ? "…" : ""}`
      hits.push({ work, chapter, snippet })
      if (hits.length >= limit) break
    }
  }

  const scope = targets.map((w) => `${w.id} (${compressRanges(w.chapters)})`).join(", ")
  if (hits.length === 0) {
    return `No matches for "${opts.query}" in: ${scope}.\nTry another spelling or pass work= to search a Yasht or another work (see list_works).`
  }
  const lines = [`Matches for "${opts.query}" — showing ${hits.length} in: ${scope}`, ""]
  for (const hit of hits) {
    const label = hit.work.mode === "single" ? hit.work.id : `${hit.work.id} ${hit.chapter}`
    lines.push(`- ${label}: "${hit.snippet}"`)
  }
  if (opts.work === undefined) lines.push("", "Default search covers Yasna, Visperad and Vendidad only. Pass work= to search elsewhere.")
  return lines.join("\n")
}

export interface GlossaryEntry {
  term: string
  definition: string
}

async function loadGlossary(): Promise<GlossaryEntry[]> {
  if (glossaryCache) return glossaryCache
  const promise = (async () => {
    const html = await fetchPage("zglos.html")
    const entries: GlossaryEntry[] = []
    const re = /<tr[^>]*>\s*<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(html))) {
      const term = htmlToText(m[1]).replace(/\s+/g, " ").trim()
      const definition = htmlToText(m[2]).replace(/\s+/g, " ").trim()
      if (term && definition) entries.push({ term, definition })
    }
    if (entries.length === 0) throw new AvestaError("avesta.org glossary page had no entries")
    return entries
  })().catch((e) => {
    glossaryCache = null
    throw e
  })
  glossaryCache = promise
  return promise
}

export async function glossary(query: string, limit = 5): Promise<string> {
  const q = query.trim().toLowerCase()
  if (q.length < 2 || q.length > 80) throw new AvestaError("query must be 2 to 80 characters")
  const n = Math.min(Math.max(Math.trunc(limit), 1), 20)
  const entries = await loadGlossary()
  const scored: Array<{ entry: GlossaryEntry; score: number }> = []
  for (const entry of entries) {
    const term = entry.term.toLowerCase()
    let score = 0
    if (term === q) score = 4
    else if (term.startsWith(q)) score = 3
    else if (term.includes(q)) score = 2
    else if (entry.definition.toLowerCase().includes(q)) score = 1
    if (score > 0) scored.push({ entry, score })
  }
  if (scored.length === 0) return `No glossary entry matches "${query}".`
  scored.sort((a, b) => b.score - a.score || a.entry.term.localeCompare(b.entry.term))
  const shown = scored.slice(0, n)
  const lines = [`Glossary — ${scored.length} match${scored.length === 1 ? "" : "es"} for "${query}"`, ""]
  for (const { entry } of shown) {
    const def = entry.definition.length > 600 ? `${entry.definition.slice(0, 599)}…` : entry.definition
    lines.push(`${entry.term} — ${def}`, "")
  }
  return lines.join("\n").trim()
}

/** Split a chapter into numbered verses. Drops a leading chapter-number line (e.g. "28." or "53."). */
export function splitVerses(chapter: number, text: string): Array<{ n: number; text: string }> {
  const marks: Array<{ n: number; start: number; end: number }> = []
  const re = /^(\d{1,2})\.\s*$/gm
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) marks.push({ n: Number(m[1]), start: m.index, end: re.lastIndex })
  if (marks.length > 0 && marks[0].n === chapter && marks[0].start < 100) marks.shift()
  if (marks.length === 0) {
    const body = text.replace(/\s+/g, " ").trim()
    return body ? [{ n: 1, text: body }] : []
  }
  const out: Array<{ n: number; text: string }> = []
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1].start : text.length
    const body = text.slice(marks[i].end, end).replace(/\s+/g, " ").trim()
    if (body) out.push({ n: marks[i].n, text: body })
  }
  return out
}

function utcDay(date?: string): { day: number; label: string } {
  if (date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
    if (!m) throw new AvestaError("date must be YYYY-MM-DD")
    const y = Number(m[1])
    const mo = Number(m[2])
    const d = Number(m[3])
    const ms = Date.UTC(y, mo - 1, d)
    const check = new Date(ms)
    if (Number.isNaN(ms) || check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
      throw new AvestaError("date is not a real calendar day")
    }
    return { day: Math.floor(ms / 86400000), label: date.trim() }
  }
  const now = new Date()
  const ms = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return { day: Math.floor(ms / 86400000), label: now.toISOString().slice(0, 10) }
}

async function gathaVerse(chapter: number, verseIndex: number): Promise<{ chapter: number; verse: number; text: string }> {
  const work = findWork("gathas")
  const { text } = await chapterText(work, chapter)
  const verses = splitVerses(chapter, text)
  if (verses.length === 0) throw new AvestaError(`No verses found in Yasna ${chapter} on avesta.org.`)
  const pick = verses[((verseIndex % verses.length) + verses.length) % verses.length]
  return { chapter, verse: pick.n, text: pick.text }
}

export async function dailyVerse(date?: string): Promise<string> {
  const { day, label } = utcDay(date)
  const gathas = GATHA_CHAPTERS.length
  const chapter = GATHA_CHAPTERS[((day % gathas) + gathas) % gathas]
  const verseIndex = Math.floor(day / gathas)
  const pick = await gathaVerse(chapter, verseIndex)
  return `Gathas — Yasna ${pick.chapter}, verse ${pick.verse} (${label})\n\n${pick.text}`
}

export async function randomVerse(): Promise<string> {
  const chapter = GATHA_CHAPTERS[Math.floor(Math.random() * GATHA_CHAPTERS.length)]
  const pick = await gathaVerse(chapter, Math.floor(Math.random() * 1000))
  return `Gathas — Yasna ${pick.chapter}, verse ${pick.verse}\n\n${pick.text}`
}
