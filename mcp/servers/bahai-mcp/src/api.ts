/**
 * Baháʼí writings — the official Baháʼí Reference Library XHTML downloads.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Source:
 *   https://www.bahai.org/library/authoritative-texts/:path.xhtml
 *
 * The XHTML files carry the official English translations. This server strips
 * the table of contents and formatting, splits each work into sections at its
 * headings (plus the numbered Gleanings), splits very long sections into parts
 * at paragraph boundaries, and searches one work at a time.
 */
const BASE = "https://www.bahai.org/library/authoritative-texts"
const UA = "awesome-servers-mcp/1.0 (bahai-mcp)"
const MAX_TEXT = 18000
const MAX_SECTION = 9000

export class BahaiError extends Error {}

export interface Work {
  id: string
  title: string
  author: string
  path: string
}

export const WORKS: Work[] = [
  { id: "kitab-i-aqdas", title: "The Kitáb-i-Aqdas", author: "Bahá’u’lláh", path: "bahaullah/kitab-i-aqdas/kitab-i-aqdas" },
  { id: "hidden-words", title: "The Hidden Words", author: "Bahá’u’lláh", path: "bahaullah/hidden-words/hidden-words" },
  { id: "kitab-i-iqan", title: "The Kitáb-i-Íqán", author: "Bahá’u’lláh", path: "bahaullah/kitab-i-iqan/kitab-i-iqan" },
  { id: "gleanings", title: "Gleanings from the Writings of Bahá’u’lláh", author: "Bahá’u’lláh", path: "bahaullah/gleanings-writings-bahaullah/gleanings-writings-bahaullah" },
  { id: "gems-divine-mysteries", title: "Gems of Divine Mysteries", author: "Bahá’u’lláh", path: "bahaullah/gems-divine-mysteries/gems-divine-mysteries" },
  { id: "prayers-meditations", title: "Prayers and Meditations", author: "Bahá’u’lláh", path: "bahaullah/prayers-meditations/prayers-meditations" },
  { id: "summons-lord-hosts", title: "The Summons of the Lord of Hosts", author: "Bahá’u’lláh", path: "bahaullah/summons-lord-hosts/summons-lord-hosts" },
  { id: "tablets-bahaullah", title: "Tablets of Bahá’u’lláh", author: "Bahá’u’lláh", path: "bahaullah/tablets-bahaullah/tablets-bahaullah" },
  { id: "epistle-son-wolf", title: "Epistle to the Son of the Wolf", author: "Bahá’u’lláh", path: "bahaullah/epistle-son-wolf/epistle-son-wolf" },
  { id: "tabernacle-unity", title: "The Tabernacle of Unity", author: "Bahá’u’lláh", path: "bahaullah/tabernacle-unity/tabernacle-unity" },
  { id: "call-divine-beloved", title: "The Call of the Divine Beloved", author: "Bahá’u’lláh", path: "bahaullah/call-divine-beloved/call-divine-beloved" },
  { id: "days-remembrance", title: "Days of Remembrance", author: "Bahá’u’lláh", path: "bahaullah/days-remembrance/days-remembrance" },
  { id: "selections-writings-bab", title: "Selections from the Writings of the Báb", author: "The Báb", path: "the-bab/selections-writings-bab/selections-writings-bab" },
  { id: "some-answered-questions", title: "Some Answered Questions", author: "‘Abdu’l-Bahá", path: "abdul-baha/some-answered-questions/some-answered-questions" },
  { id: "paris-talks", title: "Paris Talks", author: "‘Abdu’l-Bahá", path: "abdul-baha/paris-talks/paris-talks" },
  { id: "selections-writings-abdul-baha", title: "Selections from the Writings of ‘Abdu’l-Bahá", author: "‘Abdu’l-Bahá", path: "abdul-baha/selections-writings-abdul-baha/selections-writings-abdul-baha" },
  { id: "promulgation-universal-peace", title: "The Promulgation of Universal Peace", author: "‘Abdu’l-Bahá", path: "abdul-baha/promulgation-universal-peace/promulgation-universal-peace" },
  { id: "tablets-divine-plan", title: "Tablets of the Divine Plan", author: "‘Abdu’l-Bahá", path: "abdul-baha/tablets-divine-plan/tablets-divine-plan" },
  { id: "will-testament-abdul-baha", title: "Will and Testament of ‘Abdu’l-Bahá", author: "‘Abdu’l-Bahá", path: "abdul-baha/will-testament-abdul-baha/will-testament-abdul-baha" },
  { id: "memorials-faithful", title: "Memorials of the Faithful", author: "‘Abdu’l-Bahá", path: "abdul-baha/memorials-faithful/memorials-faithful" },
  { id: "travelers-narrative", title: "A Traveller’s Narrative", author: "‘Abdu’l-Bahá", path: "abdul-baha/travelers-narrative/travelers-narrative" },
  { id: "bahai-administration", title: "Bahá’í Administration", author: "Shoghi Effendi", path: "shoghi-effendi/bahai-administration/bahai-administration" },
  { id: "world-order-bahaullah", title: "The World Order of Bahá’u’lláh", author: "Shoghi Effendi", path: "shoghi-effendi/world-order-bahaullah/world-order-bahaullah" },
  { id: "god-passes-by", title: "God Passes By", author: "Shoghi Effendi", path: "shoghi-effendi/god-passes-by/god-passes-by" },
  { id: "advent-divine-justice", title: "The Advent of Divine Justice", author: "Shoghi Effendi", path: "shoghi-effendi/advent-divine-justice/advent-divine-justice" },
  { id: "promised-day-come", title: "The Promised Day Is Come", author: "Shoghi Effendi", path: "shoghi-effendi/promised-day-come/promised-day-come" },
  { id: "citadel-faith", title: "The Citadel of Faith", author: "Shoghi Effendi", path: "shoghi-effendi/citadel-faith/citadel-faith" },
  { id: "decisive-hour", title: "The Decisive Hour", author: "Shoghi Effendi", path: "shoghi-effendi/decisive-hour/decisive-hour" },
  { id: "bahai-prayers", title: "Bahá’í Prayers", author: "Bahá’u’lláh, the Báb and ‘Abdu’l-Bahá", path: "prayers/bahai-prayers/bahai-prayers" },
  { id: "bahai-prayers-tablets-children", title: "Bahá’í Prayers and Tablets for Children", author: "Bahá’u’lláh, the Báb and ‘Abdu’l-Bahá", path: "prayers/bahai-prayers-tablets-children/bahai-prayers-tablets-children" },
  { id: "turning-point", title: "Turning Point", author: "Universal House of Justice", path: "the-universal-house-of-justice/turning-point/turning-point" },
  { id: "institution-of-the-counsellors", title: "The Institution of the Counsellors", author: "Universal House of Justice", path: "the-universal-house-of-justice/the-institution-of-the-counsellors/the-institution-of-the-counsellors" },
]

interface ParsedBlock {
  heading: boolean
  text: string
}

interface Section {
  title: string
  text: string
}

const cache = new Map<string, Section[]>()

export function resetCache(): void {
  cache.clear()
}

function parseWork(work: string): Work {
  const id = (work ?? "").trim().toLowerCase()
  const found = WORKS.find((w) => w.id === id)
  if (!found) throw new BahaiError(`unknown work "${work}"; use list_works to see all ${WORKS.length} works`)
  return found
}

function pageUrl(work: Work): string {
  const dir = work.path.split("/").slice(0, -1).join("/")
  return `${BASE}/${dir}`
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

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code.startsWith("#")) {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match
  })
}

function cleanInline(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
}

function parseBlocks(html: string): ParsedBlock[] {
  let body = html
  const bodyAt = body.indexOf("<body")
  if (bodyAt >= 0) body = body.slice(bodyAt)
  body = body.replace(/<(script|style|nav)[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ")
  // Headings h2-h4 become block markers; the h1 work title is dropped.
  body = body.replace(/<h([2-4])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, _lvl: string, inner: string) => {
    return `\n\n@@HEADING@@ ${cleanInline(inner)}\n\n`
  })
  body = body.replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, "\n\n")
  body = body.replace(/<br\s*\/?>/gi, "\n")
  body = body.replace(/<\/\s*(?:p|div|blockquote|li|tr|td|h[1-6])\s*>/gi, "\n\n")
  body = body.replace(/<[^>]+>/g, "")
  const text = decodeEntities(body).replace(/\u00a0/g, " ").replace(/\u200b/g, "")
  const blocks: ParsedBlock[] = []
  for (const raw of text.split(/\n\s*\n/)) {
    const part = raw
      .split("\n")
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .filter((line) => line.length > 0)
      .join("\n")
      .trim()
    if (!part) continue
    if (part.startsWith("@@HEADING@@ ")) {
      const title = part.slice("@@HEADING@@ ".length).replace(/\s+/g, " ").trim()
      if (title) blocks.push({ heading: true, text: title })
    } else if (/^[–-]\s*[IVXLC]+\s*[–-]$/.test(part)) {
      blocks.push({ heading: true, text: `Gleaning ${part.replace(/[–\-\s]/g, "")}` })
    } else {
      blocks.push({ heading: false, text: part })
    }
  }
  return blocks
}

function splitLong(title: string, text: string): Section[] {
  if (text.length <= MAX_SECTION) return [{ title, text }]
  const paragraphs = text.split("\n\n").filter((p) => p.trim())
  const parts: string[] = []
  let cur = ""
  for (const p of paragraphs) {
    if (cur && cur.length + 2 + p.length > MAX_SECTION) {
      parts.push(cur)
      cur = p
    } else {
      cur = cur ? `${cur}\n\n${p}` : p
    }
  }
  if (cur) parts.push(cur)
  if (parts.length <= 1) return [{ title, text }]
  return parts.map((part, i) => ({ title: `${title} (part ${i + 1} of ${parts.length})`, text: part }))
}

function buildSections(blocks: ParsedBlock[]): Section[] {
  const raw: Array<{ title: string | null; paras: string[] }> = []
  let cur: { title: string | null; paras: string[] } = { title: null, paras: [] }
  for (const b of blocks) {
    if (b.heading) {
      if (cur.title !== null || cur.paras.length) raw.push({ title: cur.title, paras: cur.paras })
      cur = { title: b.text, paras: [] }
    } else {
      cur.paras.push(b.text)
    }
  }
  if (cur.title !== null || cur.paras.length) raw.push({ title: cur.title, paras: cur.paras })
  const hasHeadings = raw.some((r) => r.title)
  const sections: Section[] = []
  for (const r of raw) {
    const text = r.paras.join("\n\n").trim()
    if (!text) continue
    if (!hasHeadings && !r.title) {
      sections.push(...splitLong("Full text", text))
    } else {
      if (!r.title) continue // drop metadata before the first heading
      sections.push(...splitLong(r.title, text))
    }
  }
  if (!sections.length) throw new BahaiError("the work returned no readable text")
  return sections
}

async function loadSections(work: Work): Promise<Section[]> {
  const hit = cache.get(work.id)
  if (hit) return hit
  const url = `${BASE}/${work.path}.xhtml`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/xhtml+xml, text/html;q=0.9", "user-agent": UA },
    })
    if (!res.ok) throw new BahaiError(`Baháʼí Reference Library responded HTTP ${res.status}`)
    const html = await res.text()
    if (!html.trim()) throw new BahaiError("Baháʼí Reference Library returned an empty page")
    const sections = buildSections(parseBlocks(html))
    cache.set(work.id, sections)
    return sections
  } catch (e) {
    if (e instanceof BahaiError) throw e
    if ((e as Error).name === "AbortError") throw new BahaiError("Baháʼí Reference Library request timed out")
    throw new BahaiError(`Baháʼí Reference Library request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function snippet(text: string, query: string, radius = 100): string {
  const at = text.toLowerCase().indexOf(query.toLowerCase())
  if (at < 0) return text.slice(0, 240)
  const start = Math.max(0, at - radius)
  const end = Math.min(text.length, at + query.length + radius)
  const flat = text.slice(start, end).replace(/\s+/g, " ").trim()
  return `${start > 0 ? "…" : ""}${flat}${end < text.length ? "…" : ""}`
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use list_sections to choose a smaller section]`
}

export function listWorks(): string {
  const lines = [`Baháʼí Reference Library — ${WORKS.length} works in English`, ""]
  for (const w of WORKS) lines.push(`${w.id} — ${w.title} (${w.author})`)
  lines.push("", "Call list_sections with a work id, then get_section to read, or search_work to search inside one work.")
  return lines.join("\n")
}

export async function listSections(opts: { work: string }): Promise<string> {
  const work = parseWork(opts.work)
  const sections = await loadSections(work)
  const lines = [`${work.title} — ${work.author} — ${sections.length} sections`, ""]
  for (let i = 0; i < sections.length; i++) lines.push(`${i + 1} — ${sections[i].title}`)
  lines.push("", `Call get_section with work="${work.id}" and a section number (1–${sections.length}).`)
  return cap(lines.join("\n"))
}

export async function getSection(opts: { work: string; section: number }): Promise<string> {
  const work = parseWork(opts.work)
  const sectionNum = opts.section
  if (!Number.isInteger(sectionNum) || sectionNum < 1) throw new BahaiError("section must be a positive integer")
  const sections = await loadSections(work)
  if (sectionNum > sections.length) {
    throw new BahaiError(`section must be between 1 and ${sections.length} for ${work.id}; use list_sections to see them`)
  }
  const sec = sections[sectionNum - 1]
  let body = sec.text
  if (body.length > MAX_TEXT) body = `${body.slice(0, MAX_TEXT)}\n\n… [truncated: ${body.length} characters total]`
  return [`# ${work.title} — ${sec.title}`, `Author: ${work.author}`, `Source: ${pageUrl(work)}`, "", body].join("\n")
}

export async function searchWork(opts: { work: string; query: string; limit?: number }): Promise<string> {
  const work = parseWork(opts.work)
  const query = (opts.query ?? "").trim()
  if (!query) throw new BahaiError("query must not be empty")
  if (query.length > 100) throw new BahaiError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 8
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new BahaiError("limit must be an integer between 1 and 20")
  }
  const sections = await loadSections(work)
  const q = query.toLowerCase()
  const matches: Array<{ section: string; text: string }> = []
  for (const sec of sections) {
    for (const para of sec.text.split("\n\n")) {
      if (para.toLowerCase().includes(q)) matches.push({ section: sec.title, text: snippet(para, query) })
    }
  }
  if (!matches.length) return `No matches for "${query}" in ${work.title}. Try a shorter word, or another work from list_works.`
  const shown = matches.slice(0, limit)
  const lines = [
    `Search "${query}" in ${work.title} — ${matches.length} match${matches.length === 1 ? "" : "es"}${matches.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (let i = 0; i < shown.length; i++) lines.push(`${i + 1}. [${shown[i].section}] ${shown[i].text}`)
  lines.push("", `Use list_sections with work="${work.id}" and get_section to read a full section.`)
  return cap(lines.join("\n"))
}
