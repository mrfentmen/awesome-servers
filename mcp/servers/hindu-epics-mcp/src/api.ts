/**
 * Hindu epics — Ramayana and Mahabharata via the Wikisource MediaWiki API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://en.wikisource.org/w/api.php?action=parse&page=The_Ramayana&prop=links
 *   https://en.wikisource.org/w/api.php?action=parse&page=The_Mahabharata&prop=links
 *   https://en.wikisource.org/w/api.php?action=parse&page=:page&prop=text
 *
 * Ramayana: Ralph T. H. Griffith's verse translation (Books I–VI as available).
 * Mahabharata: Kisari Mohan Ganguli's prose translation (18 books).
 */
const WIKISOURCE = "https://en.wikisource.org/w/api.php"
const UA = "awesome-servers-mcp/1.0 (hindu-epics-mcp)"
const MAX_TEXT = 18000

export class EpicError extends Error {}

export type EpicId = "ramayana" | "mahabharata"

export const EPICS: Array<{ id: EpicId; name: string; translator: string; note: string }> = [
  {
    id: "ramayana",
    name: "Ramayana",
    translator: "Ralph T. H. Griffith",
    note: "Valmiki's epic in Griffith's verse translation; six books (cantos) as available on Wikisource.",
  },
  {
    id: "mahabharata",
    name: "Mahabharata",
    translator: "Kisari Mohan Ganguli",
    note: "Vyasa's epic in Ganguli's prose translation; 18 books (parvas) with numbered sections.",
  },
]

const RAMAYANA_BOOK_NAMES: Record<number, string> = {
  1: "Bāla Kāṇḍa",
  2: "Ayodhyā Kāṇḍa",
  3: "Āraṇya Kāṇḍa",
  4: "Kiṣkindhā Kāṇḍa",
  5: "Sundara Kāṇḍa",
  6: "Yuddha Kāṇḍa",
  7: "Uttara Kāṇḍa",
}

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 }

function romanToInt(s: string): number {
  let total = 0
  for (let i = 0; i < s.length; i++) {
    const cur = ROMAN[s[i]]
    if (!cur) return 0
    const next = ROMAN[s[i + 1]]
    total += next && next > cur ? -cur : cur
  }
  return total
}

interface WikiLink {
  "*"?: string
}

interface ParseLinksResponse {
  parse?: { links?: WikiLink[] }
}

interface ParseTextResponse {
  parse?: { text?: { "*"?: string } }
}

interface RamayanaCanto {
  number: number
  title: string
  page: string
}

interface RamayanaBook {
  number: number
  roman: string
  name: string
  cantos: RamayanaCanto[]
}

interface MahabharataBook {
  number: number
  name: string
  page: string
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
    if (!res.ok) throw new EpicError(`Wikisource responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new EpicError("Wikisource returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new EpicError("Wikisource returned an empty reply")
    cache.set(url, data)
    return data as Record<string, unknown>
  } catch (e) {
    if (e instanceof EpicError) throw e
    if ((e as Error).name === "AbortError") throw new EpicError("Wikisource request timed out")
    throw new EpicError(`Wikisource request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function apiUrl(params: Record<string, string>): string {
  const q = new URLSearchParams({ format: "json", ...params })
  return `${WIKISOURCE}?${q.toString()}`
}

function linksFrom(data: Record<string, unknown>): string[] {
  const parsed = (data as ParseLinksResponse).parse
  const links = Array.isArray(parsed?.links) ? parsed.links : []
  return links
    .map((l) => l["*"])
    .filter((t): t is string => typeof t === "string" && t.length > 0)
}

function parseEpic(scripture: string): EpicId {
  const id = (scripture ?? "").trim().toLowerCase()
  if (id !== "ramayana" && id !== "mahabharata") {
    throw new EpicError(`Unknown scripture "${scripture}". Use "ramayana" or "mahabharata".`)
  }
  return id
}

async function loadRamayanaBooks(): Promise<RamayanaBook[]> {
  const data = await getJson(apiUrl({ action: "parse", page: "The Ramayana", prop: "links", pllimit: "max", redirects: "1" }))
  const titles = linksFrom(data).filter((t) => /^The Ramayana\/Book [IVX]+\/Canto /.test(t))
  const books = new Map<number, RamayanaBook>()
  for (const page of titles) {
    const m = /^The Ramayana\/Book ([IVX]+)\/Canto ([IVXLC]+)(?::\s*(.*))?$/.exec(page)
    if (!m) continue
    const bookNum = romanToInt(m[1])
    const cantoNum = romanToInt(m[2])
    if (!bookNum || !cantoNum) continue
    let book = books.get(bookNum)
    if (!book) {
      book = { number: bookNum, roman: m[1], name: RAMAYANA_BOOK_NAMES[bookNum] ?? `Book ${m[1]}`, cantos: [] }
      books.set(bookNum, book)
    }
    if (!book.cantos.some((c) => c.number === cantoNum)) {
      const title = (m[3] ?? "").trim() || `Canto ${m[2]}`
      book.cantos.push({ number: cantoNum, title, page })
    }
  }
  const sorted = [...books.values()].sort((a, b) => a.number - b.number)
  for (const b of sorted) b.cantos.sort((a, c) => a.number - c.number)
  if (!sorted.length || !sorted.some((b) => b.cantos.length)) {
    throw new EpicError("Wikisource returned no Ramayana cantos")
  }
  return sorted
}

async function loadMahabharataBooks(): Promise<MahabharataBook[]> {
  const data = await getJson(apiUrl({ action: "parse", page: "The Mahabharata", prop: "links", pllimit: "max", redirects: "1" }))
  const titles = linksFrom(data).filter((t) => /^The Mahabharata\/Book \d+: [^/]+$/.test(t))
  const books = new Map<number, MahabharataBook>()
  for (const page of titles) {
    const m = /^The Mahabharata\/Book (\d+): (.+)$/.exec(page)
    if (!m) continue
    const n = Number(m[1])
    if (!Number.isInteger(n) || n < 1 || books.has(n)) continue
    books.set(n, { number: n, name: m[2].trim(), page })
  }
  const sorted = [...books.values()].sort((a, b) => a.number - b.number)
  if (!sorted.length) throw new EpicError("Wikisource returned no Mahabharata books")
  return sorted
}

async function loadMahabharataSections(book: MahabharataBook): Promise<Array<{ number: number; page: string }>> {
  const data = await getJson(
    apiUrl({ action: "parse", page: book.page, prop: "links", pllimit: "max", redirects: "1" })
  )
  const prefix = `${book.page}/Section `
  const sections = new Map<number, { number: number; page: string }>()
  for (const page of linksFrom(data)) {
    if (!page.startsWith(prefix)) continue
    const tail = page.slice(prefix.length)
    if (!/^\d+$/.test(tail)) continue
    const n = Number(tail)
    if (n >= 1 && !sections.has(n)) sections.set(n, { number: n, page })
  }
  return [...sections.values()].sort((a, b) => a.number - b.number)
}

export function listScriptures(): string {
  const lines = ["Hindu epics on Wikisource — English translations", ""]
  for (const e of EPICS) {
    lines.push(`${e.id} — ${e.name}`)
    lines.push(`  ${e.translator} · ${e.note}`)
  }
  lines.push("", "Use list_books with a scripture id, then list_sections with a book number, then get_section to read.")
  return lines.join("\n")
}

export async function listBooks(opts: { scripture: string }): Promise<string> {
  const epic = parseEpic(opts.scripture)
  if (epic === "ramayana") {
    const books = await loadRamayanaBooks()
    const lines = [`Ramayana — Valmiki, translated by Ralph T. H. Griffith (${books.length} books available on Wikisource)`, ""]
    for (const b of books) {
      lines.push(`${b.number} — ${b.name} (Book ${b.roman}) — ${b.cantos.length} cantos`)
    }
    lines.push("", `Call list_sections with scripture="ramayana" and a book number (1–${books.length}) to see its cantos.`)
    return lines.join("\n")
  }
  const books = await loadMahabharataBooks()
  const lines = [`Mahabharata — Vyasa, translated by Kisari Mohan Ganguli (${books.length} books)`, ""]
  for (const b of books) lines.push(`${b.number} — ${b.name}`)
  lines.push("", `Call list_sections with scripture="mahabharata" and a book number (1–${books.length}) to see its sections.`)
  return lines.join("\n")
}

export async function listSections(opts: { scripture: string; book: number }): Promise<string> {
  const epic = parseEpic(opts.scripture)
  const bookNum = opts.book
  if (!Number.isInteger(bookNum) || bookNum < 1) throw new EpicError("book must be a positive integer")
  if (epic === "ramayana") {
    const books = await loadRamayanaBooks()
    const book = books.find((b) => b.number === bookNum)
    if (!book) throw new EpicError(`book must be between 1 and ${books[books.length - 1].number} for the Ramayana`)
    const lines = [
      `The Ramayana, Book ${book.number}: ${book.name} (Book ${book.roman}) — ${book.cantos.length} cantos`,
      "",
    ]
    for (const c of book.cantos) lines.push(`${c.number} — ${c.title}`)
    lines.push("", `Call get_section with scripture="ramayana", book=${book.number} and a canto number (1–${book.cantos.length}).`)
    return lines.join("\n")
  }
  const books = await loadMahabharataBooks()
  const book = books.find((b) => b.number === bookNum)
  if (!book) throw new EpicError(`book must be between 1 and ${books[books.length - 1].number} for the Mahabharata`)
  const sections = await loadMahabharataSections(book)
  if (!sections.length) throw new EpicError(`Wikisource returned no sections for Mahabharata book ${book.number}: ${book.name}`)
  const lines = [`The Mahabharata, Book ${book.number}: ${book.name} — ${sections.length} sections`, ""]
  for (const s of sections) lines.push(`${s.number} — Section ${s.number}`)
  lines.push("", `Call get_section with scripture="mahabharata", book=${book.number} and a section number (1–${sections.length}).`)
  return lines.join("\n")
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

function cleanHtml(html: string): string {
  let h = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
  const dataAt = h.indexOf('id="ws-data"')
  if (dataAt >= 0) {
    const after = h.indexOf("</div>", dataAt)
    if (after >= 0) {
      h = h.slice(after + 6).replace(/^\s*(?:<\/div>\s*)+/, "")
    }
  }
  h = h
    .replace(/<div[^>]*class="[^"]*licenseContainer[^"]*"[\s\S]*$/i, "")
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<\s*br\s*\/?[^>]*>/gi, "\n")
    .replace(/<\s*\/\s*(?:p|div|h[1-6]|li|blockquote|tr)\s*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
  return decodeEntities(h)
    .replace(/\u200b/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export async function getSection(opts: { scripture: string; book: number; section: number }): Promise<string> {
  const epic = parseEpic(opts.scripture)
  const bookNum = opts.book
  const sectionNum = opts.section
  if (!Number.isInteger(bookNum) || bookNum < 1) throw new EpicError("book must be a positive integer")
  if (!Number.isInteger(sectionNum) || sectionNum < 1) throw new EpicError("section must be a positive integer")
  let pageTitle = ""
  let header = ""
  let credit = ""
  if (epic === "ramayana") {
    const books = await loadRamayanaBooks()
    const book = books.find((b) => b.number === bookNum)
    if (!book) throw new EpicError(`book must be between 1 and ${books[books.length - 1].number} for the Ramayana`)
    const canto = book.cantos.find((c) => c.number === sectionNum)
    if (!canto) {
      throw new EpicError(
        `canto must be between 1 and ${book.cantos.length} for Ramayana book ${book.number} (${book.name}); use list_sections to see them`
      )
    }
    pageTitle = canto.page
    header = `The Ramayana — Book ${book.number} (${book.name}), Canto ${canto.number}: ${canto.title}`
    credit = "Ralph T. H. Griffith"
  } else {
    const books = await loadMahabharataBooks()
    const book = books.find((b) => b.number === bookNum)
    if (!book) throw new EpicError(`book must be between 1 and ${books[books.length - 1].number} for the Mahabharata`)
    const sections = await loadMahabharataSections(book)
    const sec = sections.find((s) => s.number === sectionNum)
    if (!sec) {
      throw new EpicError(
        `section must be between 1 and ${sections.length} for Mahabharata book ${book.number} (${book.name}); use list_sections to see them`
      )
    }
    pageTitle = sec.page
    header = `The Mahabharata — Book ${book.number}: ${book.name}, Section ${sec.number}`
    credit = "Kisari Mohan Ganguli"
  }
  const data = await getJson(apiUrl({ action: "parse", page: pageTitle, prop: "text", redirects: "1" }))
  const html = (data as ParseTextResponse).parse?.text?.["*"]
  if (typeof html !== "string" || !html.trim()) throw new EpicError(`Wikisource returned no text for "${pageTitle}"`)
  let text = cleanHtml(html)
  if (!text) throw new EpicError(`Wikisource returned empty text for "${pageTitle}"`)
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use list_sections to choose another canto or section]`
  }
  const source = `https://en.wikisource.org/wiki/${encodeURI(pageTitle.replace(/ /g, "_"))}`
  return [`# ${header}`, `Translation: ${credit} (Wikisource)`, `Source: ${source}`, "", text].join("\n")
}
