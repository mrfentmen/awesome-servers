/**
 * Jain texts — the Wikisource MediaWiki API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://en.wikisource.org/w/api.php?action=parse&page=:page&prop=text&format=json
 *
 * Texts: Dravyasamgraha (Nemicandra, trans. Ghoshal, 1917), the Âkârâṅga Sûtra
 * (Jacobi, 1884 — the portion transcribed on Wikisource), The Heart of Jainism
 * (Stevenson, 1915) and Outlines of Jainism (Jaini, 1916).
 */
const WIKISOURCE = "https://en.wikisource.org/w/api.php"
const UA = "awesome-servers-mcp/1.0 (jain-mcp)"
const MAX_TEXT = 18000

export class JainError extends Error {}

export type TextId = "dravyasamgraha" | "acaranga-sutra" | "heart-of-jainism" | "outlines-of-jainism"

interface SectionRef {
  title: string
  page: string
}

export interface JainText {
  id: TextId
  name: string
  credit: string
  year: number
  note: string
  sections: SectionRef[]
}

const HEART_PARTS = ["Chapter 1", "Chapter 2", "Chapter 3", "Chapter 4", "Chapter 5", "Chapter 6", "Chapter 7", "Chapter 8", "Chapter 9", "Chapter 10", "Chapter 11", "Chapter 12", "Chapter 13", "Chapter 14", "Chapter 15", "Chapter 16", "Appendix"]

const OUTLINES_PARTS: Array<{ title: string; page: string }> = [
  { title: "Preface", page: "Preface" },
  { title: "Preliminary Note", page: "Preliminary Note" },
  { title: "Introduction and History", page: "Introduction and History" },
  { title: "Part 1, Chapter 1", page: "Part 1/Chapter 1" },
  { title: "Part 1, Chapter 2", page: "Part 1/Chapter 2" },
  { title: "Part 1, Chapter 3", page: "Part 1/Chapter 3" },
  { title: "Part 1, Chapter 4", page: "Part 1/Chapter 4" },
  { title: "Part 2, Chapter 1", page: "Part 2/Chapter 1" },
  { title: "Part 2, Chapter 2", page: "Part 2/Chapter 2" },
  { title: "Appendix 1", page: "Appendix 1" },
  { title: "Appendix 2", page: "Appendix 2" },
  { title: "Appendix 3", page: "Appendix 3" },
  { title: "Appendix 4", page: "Appendix 4" },
  { title: "Appendix 5", page: "Appendix 5" },
  { title: "Bibliographical Note", page: "Bibliographical Note" },
]

export const TEXTS: JainText[] = [
  {
    id: "dravyasamgraha",
    name: "Dravyasamgraha",
    credit: "Nemicandra, translated by Sarat Chandra Ghoshal",
    year: 1917,
    note: "A 10th-century Jain exposition of the six substances (dravyas) — complete text on Wikisource.",
    sections: [{ title: "Dravyasamgraha (complete text)", page: "Dravyasamgraha" }],
  },
  {
    id: "acaranga-sutra",
    name: "Âkârâṅga Sûtra",
    credit: "translated by Hermann Jacobi",
    year: 1884,
    note: "The first lecture of Book 1, Knowledge of the Weapon — the portion transcribed on Wikisource (Sacred Books of the East, vol. 22).",
    sections: [
      {
        title: "Book 1, Lecture 1: Knowledge of the Weapon",
        page: "Sacred Books of the East/Volume 22/Âkârâṅga Sûtra/Book 1/Lecture 1",
      },
    ],
  },
  {
    id: "heart-of-jainism",
    name: "The Heart of Jainism",
    credit: "Alice Margaret Sinclair Stevenson",
    year: 1915,
    note: "A study of Jain beliefs and practices in sixteen chapters and an appendix.",
    sections: HEART_PARTS.map((p) => ({ title: p, page: `The Heart of Jainism/${p}` })),
  },
  {
    id: "outlines-of-jainism",
    name: "Outlines of Jainism",
    credit: "Jagmanderlal Jaini",
    year: 1916,
    note: "An outline of Jain philosophy and history in two parts, with appendices.",
    sections: OUTLINES_PARTS.map((p) => ({ title: p.title, page: `Outlines of Jainism/${p.page}` })),
  },
]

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
    if (!res.ok) throw new JainError(`Wikisource responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new JainError("Wikisource returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new JainError("Wikisource returned an empty reply")
    cache.set(url, data)
    return data as Record<string, unknown>
  } catch (e) {
    if (e instanceof JainError) throw e
    if ((e as Error).name === "AbortError") throw new JainError("Wikisource request timed out")
    throw new JainError(`Wikisource request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function apiUrl(params: Record<string, string>): string {
  const q = new URLSearchParams({ format: "json", ...params })
  return `${WIKISOURCE}?${q.toString()}`
}

function parseText(text: string): JainText {
  const id = (text ?? "").trim().toLowerCase()
  const found = TEXTS.find((t) => t.id === id)
  if (!found) {
    throw new JainError(`Unknown text "${text}". Use one of: ${TEXTS.map((t) => t.id).join(", ")}.`)
  }
  return found
}

export function listTexts(): string {
  const lines = ["Jain texts on Wikisource — English translations", ""]
  for (const t of TEXTS) {
    lines.push(`${t.id} — ${t.name}`)
    lines.push(`  ${t.credit} (${t.year}) · ${t.sections.length} sections · ${t.note}`)
  }
  lines.push("", "Use list_sections with a text id, then get_section to read.")
  return lines.join("\n")
}

export function listSections(opts: { text: string }): string {
  const t = parseText(opts.text)
  const lines = [`${t.name} — ${t.credit} (${t.year}) — ${t.sections.length} sections`, ""]
  for (let i = 0; i < t.sections.length; i++) lines.push(`${i + 1} — ${t.sections[i].title}`)
  lines.push("", `Call get_section with text="${t.id}" and a section number (1–${t.sections.length}).`)
  return lines.join("\n")
}

interface ParseTextResponse {
  parse?: { text?: { "*"?: string } }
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

export async function getSection(opts: { text: string; section: number }): Promise<string> {
  const t = parseText(opts.text)
  const sectionNum = opts.section
  if (!Number.isInteger(sectionNum) || sectionNum < 1) throw new JainError("section must be a positive integer")
  if (sectionNum > t.sections.length) {
    throw new JainError(`section must be between 1 and ${t.sections.length} for ${t.id}; use list_sections to see them`)
  }
  const sec = t.sections[sectionNum - 1]
  const data = await getJson(apiUrl({ action: "parse", page: sec.page, prop: "text", redirects: "1" }))
  const html = (data as ParseTextResponse).parse?.text?.["*"]
  if (typeof html !== "string" || !html.trim()) throw new JainError(`Wikisource returned no text for "${sec.page}"`)
  let text = cleanHtml(html)
  if (!text) throw new JainError(`Wikisource returned empty text for "${sec.page}"`)
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; open the source link for the full text]`
  }
  const source = `https://en.wikisource.org/wiki/${encodeURI(sec.page.replace(/ /g, "_"))}`
  return [`# ${t.name} — ${sec.title}`, `Credit: ${t.credit} (${t.year}, Wikisource)`, `Source: ${source}`, "", text].join("\n")
}
