/**
 * Ancient and world scriptures — the urantia.dev scriptures API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://api.urantia.dev/scriptures/:slug
 *   https://api.urantia.dev/scriptures/:slug/:division
 *   https://api.urantia.dev/works/search?q=...&work=:slug&limit=N&page=1
 *
 * Public-domain translations: Bellows (Poetic Edda), Brodeur (Prose Edda),
 * Renouf & Naville (Egyptian Book of the Dead), Brinton (Aztec hymns) and
 * Evelyn-White (Hesiod, Homeric Hymns).
 */
const BASE = "https://api.urantia.dev"
const UA = "awesome-servers-mcp/1.0 (ancient-scriptures-mcp)"
const MAX_TEXT = 18000

export class AncientError extends Error {}

export interface Work {
  slug: string
  title: string
  author: string
  translator: string
  year: number
  divisionLabel: string
  unitLabel: string
  note: string
}

export const WORKS: Work[] = [
  {
    slug: "poetic-edda",
    title: "The Poetic Edda",
    author: "Old Norse tradition",
    translator: "Henry Adams Bellows",
    year: 1923,
    divisionLabel: "poem",
    unitLabel: "stanza",
    note: "Norse mythological and heroic poems.",
  },
  {
    slug: "prose-edda",
    title: "The Prose Edda",
    author: "Snorri Sturluson",
    translator: "Arthur Gilchrist Brodeur",
    year: 1916,
    divisionLabel: "part",
    unitLabel: "paragraph",
    note: "Snorri's handbook of Norse mythology and poetics.",
  },
  {
    slug: "book-of-the-dead",
    title: "The Egyptian Book of the Dead",
    author: "Ancient Egyptian tradition",
    translator: "Peter Le Page Renouf & Édouard Naville",
    year: 1904,
    divisionLabel: "chapter",
    unitLabel: "paragraph",
    note: "Egyptian funerary texts, including the Papyrus of Ani.",
  },
  {
    slug: "aztec-hymns",
    title: "Rig Veda Americanus: Aztec Hymns",
    author: "Aztec tradition",
    translator: "Daniel G. Brinton",
    year: 1890,
    divisionLabel: "hymn",
    unitLabel: "verse",
    note: "Aztec hymns and prayers in Nahuatl with English translation.",
  },
  {
    slug: "hesiod",
    title: "Hesiod: Theogony and Works and Days",
    author: "Hesiod",
    translator: "Hugh G. Evelyn-White",
    year: 1914,
    divisionLabel: "poem",
    unitLabel: "line",
    note: "Greek creation epic and farming poem.",
  },
  {
    slug: "homeric-hymns",
    title: "The Homeric Hymns",
    author: "Homeric tradition",
    translator: "Hugh G. Evelyn-White",
    year: 1914,
    divisionLabel: "hymn",
    unitLabel: "line",
    note: "Greek hymns addressed to the gods.",
  },
]

interface Division {
  division: number
  title: string | null
  firstRef?: string
  lastRef?: string
  passageCount?: number
}

interface CorpusMeta {
  slug: string
  title: string
  translator?: string
  year?: number
  divisionLabel?: string
  unitLabel?: string
  passageCount?: number
  divisions?: Division[]
}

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

async function getJson(path: string): Promise<Record<string, unknown>> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit) return hit as Record<string, unknown>
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new AncientError(`urantia.dev responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new AncientError("urantia.dev returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new AncientError("urantia.dev returned an empty reply")
    cache.set(url, data)
    return data as Record<string, unknown>
  } catch (e) {
    if (e instanceof AncientError) throw e
    if ((e as Error).name === "AbortError") throw new AncientError("urantia.dev request timed out")
    throw new AncientError(`urantia.dev request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

export function findWork(workId: string): Work {
  const key = (workId ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-")
  const work = WORKS.find((w) => w.slug === key)
  if (!work) {
    throw new AncientError(
      `Unknown text "${workId}". Use list_texts to see the available ids: ${WORKS.map((w) => w.slug).join(", ")}.`
    )
  }
  return work
}

export function listTexts(): string {
  const lines = [`Ancient scriptures on urantia.dev — ${WORKS.length} texts`, ""]
  for (const work of WORKS) {
    lines.push(`${work.slug} — ${work.title}`)
    lines.push(`  ${work.author} · ${work.translator} (${work.year}) · ${work.note}`)
  }
  lines.push(
    "",
    "Use get_text with a text id to see its divisions, then get_text with a division number to read it. Use search_text to find a word or phrase."
  )
  return lines.join("\n")
}

function cleanPassageText(text: unknown): string {
  return String(text ?? "").replace(/\s+/g, " ").trim()
}

async function loadMeta(slug: string): Promise<CorpusMeta> {
  const data = await getJson(`/scriptures/${slug}`)
  const meta = data.data as CorpusMeta | undefined
  if (!meta || !Array.isArray(meta.divisions)) {
    throw new AncientError(`urantia.dev returned no metadata for ${slug}`)
  }
  return meta
}

export async function getText(opts: { work: string; division?: number }): Promise<string> {
  const work = findWork(opts.work)
  const meta = await loadMeta(work.slug)
  const divisions = meta.divisions ?? []
  if (opts.division === undefined) {
    const lines = [
      work.title,
      `${work.author} · ${work.translator} (${work.year})`,
      `${divisions.length} ${meta.divisionLabel ?? work.divisionLabel}s · ${meta.passageCount ?? "many"} ${meta.unitLabel ?? work.unitLabel}s`,
      "",
    ]
    const titled = divisions.filter((d) => d.title)
    if (titled.length > 0) {
      lines.push(`${(meta.divisionLabel ?? work.divisionLabel).replace(/^./, (c) => c.toUpperCase())}s:`)
      for (const d of divisions.slice(0, 80)) {
        lines.push(`  ${d.division}${d.title ? ` — ${d.title}` : ""}`)
      }
      if (divisions.length > 80) lines.push(`  … and ${divisions.length - 80} more`)
    } else {
      lines.push(`Divisions: 1–${divisions.length} (${meta.divisionLabel ?? work.divisionLabel}s; this text has no division titles).`)
    }
    lines.push("", `Call get_text again with work="${work.slug}" and a ${meta.divisionLabel ?? work.divisionLabel} number (1–${divisions.length}).`)
    return lines.join("\n")
  }
  const division = opts.division
  if (!Number.isInteger(division) || division < 1 || division > divisions.length) {
    throw new AncientError(
      `${meta.divisionLabel ?? work.divisionLabel} must be an integer between 1 and ${divisions.length} for ${work.slug}`
    )
  }
  const data = await getJson(`/scriptures/${work.slug}/${division}`)
  const body = data.data as { passages?: Passage[] } | undefined
  const passages = body?.passages ?? []
  if (!passages.length) throw new AncientError(`urantia.dev returned no text for ${work.slug} ${division}`)
  const title = passages[0]?.divisionTitle || divisions[division - 1]?.title
  const header = `${work.title} — ${meta.divisionLabel ?? work.divisionLabel} ${division}${title ? `: ${title}` : ""}`
  const credit = `${work.translator} (${work.year})`
  let text = passages.map((p) => `${p.ref} ${cleanPassageText(p.text)}`).join("\n\n")
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use search_text to find passages]`
  }
  return [`# ${header}`, `Translation: ${credit}`, `Source: ${BASE}/scriptures/${work.slug}/${division}`, "", text].join("\n")
}

export async function searchText(opts: { query: string; work?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 100) throw new AncientError("query must be 2 to 100 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new AncientError("limit must be between 1 and 20")
  const targets = opts.work ? [findWork(opts.work)] : WORKS
  const rows: Array<{ work: Work; reference: string; text: string }> = []
  let total = 0
  for (const target of targets) {
    const params = new URLSearchParams({ q: query, work: target.slug, limit: String(limit), page: "1" })
    const data = await getJson(`/works/search?${params.toString()}`)
    const list = (Array.isArray(data.data) ? data.data : []) as SearchRow[]
    const meta = data.meta as { total?: number } | undefined
    if (typeof meta?.total === "number") total += meta.total
    for (const row of list) {
      if (rows.length >= limit) break
      const text = cleanPassageText(row.text)
      if (!text) continue
      rows.push({ work: target, reference: row.reference ?? "", text })
    }
  }
  const scope = opts.work ? targets[0].title : "the ancient scriptures collection"
  if (!rows.length) {
    return `No matches for "${query}" in ${scope}.\nTry another word or spelling, or omit work= to search all six texts.`
  }
  const lines = [`Matches for "${query}" in ${scope} — showing ${rows.length}${total ? ` of ${total}` : ""}`, ""]
  for (const row of rows) {
    const snippet = row.text.length > 320 ? `${row.text.slice(0, 319)}…` : row.text
    lines.push(`- ${row.work.title}, ${row.reference}: "${snippet}"`)
  }
  lines.push("", "Search uses the urantia.dev text index. The Rig Veda and other corpora are out of scope for this server.")
  return lines.join("\n")
}
