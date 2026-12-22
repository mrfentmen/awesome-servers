/**
 * Buddhist scripture — the Dhammapada (urantia.dev) and SuttaCentral suttas.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://api.urantia.dev/scriptures/dhammapada
 *   https://api.urantia.dev/scriptures/dhammapada/:chapter
 *   https://api.urantia.dev/works/search?q=...&work=dhammapada
 *   https://suttacentral.net/api/suttaplex/:collection?lang=en
 *   https://suttacentral.net/api/suttas/:uid?lang=en
 *   https://suttacentral.net/api/bilarasuttas/:uid/sujato?lang=en
 */
const URANTIA = "https://api.urantia.dev"
const SUTTACENTRAL = "https://suttacentral.net"
const UA = "awesome-servers-mcp/1.0 (buddhist-scripture-mcp)"
const MAX_TEXT = 18000

export class BuddhistError extends Error {}

export const DHAMMAPADA = {
  slug: "dhammapada",
  title: "The Dhammapada",
  author: "Buddhist tradition",
  translator: "F. Max Müller",
  year: 1881,
}

export interface Collection {
  id: string
  name: string
  desc: string
}

export const COLLECTIONS: Collection[] = [
  { id: "dn", name: "Dīgha Nikāya", desc: "Long Discourses" },
  { id: "mn", name: "Majjhima Nikāya", desc: "Middle Discourses" },
  { id: "sn", name: "Saṃyutta Nikāya", desc: "Linked Discourses" },
  { id: "an", name: "Aṅguttara Nikāya", desc: "Numbered Discourses" },
  { id: "kn", name: "Khuddaka Nikāya", desc: "Minor Collection" },
  { id: "dhp", name: "Dhammapada", desc: "Sayings of the Dhamma, grouped by chapter" },
]

interface Division {
  division: number
  title: string | null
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

interface SuttaplexEntry {
  uid?: string | null
  acronym?: string | null
  type?: string | null
  translated_title?: string | null
  original_title?: string | null
  root_name?: string | null
}

interface SuttaInfo {
  suttaplex?: SuttaplexEntry
  translation?: { title?: string | null; author?: string | null } | null
}

interface Bilara {
  msg?: string
  translation_text?: Record<string, string>
  keys_order?: string[]
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson(url: string, label: string): Promise<unknown> {
  const hit = cache.get(url)
  if (hit) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new BuddhistError(`${label} responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new BuddhistError(`${label} returned invalid JSON`)
    }
    if (!data || typeof data !== "object") throw new BuddhistError(`${label} returned an empty reply`)
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof BuddhistError) throw e
    if ((e as Error).name === "AbortError") throw new BuddhistError(`${label} request timed out`)
    throw new BuddhistError(`${label} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cleanText(text: unknown): string {
  return String(text ?? "").replace(/\s+/g, " ").trim()
}

async function loadDhammapadaMeta(): Promise<CorpusMeta> {
  const data = (await getJson(`${URANTIA}/scriptures/${DHAMMAPADA.slug}`, "urantia.dev")) as { data?: CorpusMeta }
  const meta = data.data
  if (!meta || !Array.isArray(meta.divisions)) {
    throw new BuddhistError("urantia.dev returned no metadata for the Dhammapada")
  }
  return meta
}

export async function listDhammapadaChapters(): Promise<string> {
  const meta = await loadDhammapadaMeta()
  const divisions = meta.divisions ?? []
  const lines = [
    `${DHAMMAPADA.title} — ${meta.translator ?? DHAMMAPADA.translator} (${meta.year ?? DHAMMAPADA.year})`,
    `${divisions.length} chapters · ${meta.passageCount ?? "many"} verses`,
    "",
  ]
  for (const d of divisions) {
    lines.push(`${d.division}${d.title ? ` — ${d.title}` : ""}`)
  }
  lines.push("", 'Call get_dhammapada_chapter with a chapter number, or search_dhammapada to find a verse.')
  return lines.join("\n")
}

export async function getDhammapadaChapter(opts: { chapter: number }): Promise<string> {
  const meta = await loadDhammapadaMeta()
  const divisions = meta.divisions ?? []
  const chapter = opts.chapter
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > divisions.length) {
    throw new BuddhistError(`chapter must be an integer between 1 and ${divisions.length} for the Dhammapada`)
  }
  const data = (await getJson(`${URANTIA}/scriptures/${DHAMMAPADA.slug}/${chapter}`, "urantia.dev")) as {
    data?: { passages?: Passage[] }
  }
  const passages = data.data?.passages ?? []
  if (!passages.length) throw new BuddhistError(`urantia.dev returned no text for Dhammapada chapter ${chapter}`)
  const title = passages[0]?.divisionTitle || divisions[chapter - 1]?.title
  const header = `${DHAMMAPADA.title} — chapter ${chapter}${title ? `: ${title}` : ""}`
  const credit = `${meta.translator ?? DHAMMAPADA.translator} (${meta.year ?? DHAMMAPADA.year})`
  let text = passages.map((p) => `${p.ref} ${cleanText(p.text)}`).join("\n\n")
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use search_dhammapada to find verses]`
  }
  return [
    `# ${header}`,
    `Translation: ${credit}`,
    `Source: ${URANTIA}/scriptures/${DHAMMAPADA.slug}/${chapter}`,
    "",
    text,
  ].join("\n")
}

export async function searchDhammapada(opts: { query: string; limit?: number }): Promise<string> {
  const query = cleanText(opts.query)
  if (query.length < 2 || query.length > 100) throw new BuddhistError("query must be 2 to 100 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new BuddhistError("limit must be between 1 and 20")
  const params = new URLSearchParams({ q: query, work: DHAMMAPADA.slug, limit: String(limit), page: "1" })
  const data = (await getJson(`${URANTIA}/works/search?${params.toString()}`, "urantia.dev")) as {
    data?: SearchRow[]
    meta?: { total?: number }
  }
  const list = Array.isArray(data.data) ? data.data : []
  const rows = list
    .map((row) => ({ reference: row.reference ?? "", text: cleanText(row.text) }))
    .filter((row) => row.text)
    .slice(0, limit)
  if (!rows.length) {
    return `No matches for "${query}" in ${DHAMMAPADA.title}.\nTry another word or spelling, such as "mind" or "anger".`
  }
  const total = typeof data.meta?.total === "number" ? data.meta.total : undefined
  const lines = [`Matches for "${query}" in ${DHAMMAPADA.title} — showing ${rows.length}${total !== undefined ? ` of ${total}` : ""}`, ""]
  for (const row of rows) {
    const snippet = row.text.length > 320 ? `${row.text.slice(0, 319)}…` : row.text
    lines.push(`- ${row.reference || "Dhammapada"}: "${snippet}"`)
  }
  return lines.join("\n")
}

export function listCollections(): string {
  const lines = [`SuttaCentral collections — Bhikkhu Sujato's English translation`, ""]
  for (const c of COLLECTIONS) {
    lines.push(`${c.id} — ${c.name}: ${c.desc}`)
  }
  lines.push(
    "",
    "Use list_suttas with a collection id to see its suttas, then get_sutta with a sutta id (for example dn1, mn1, sn1.1 or dhp1-20) to read it."
  )
  return lines.join("\n")
}

export async function listSuttas(opts: { collection: string; limit?: number; offset?: number }): Promise<string> {
  const collection = (opts.collection ?? "").trim().toLowerCase()
  const c = COLLECTIONS.find((x) => x.id === collection)
  if (!c) {
    throw new BuddhistError(
      `Unknown collection "${opts.collection}". Use one of: ${COLLECTIONS.map((x) => x.id).join(", ")}.`
    )
  }
  const limit = opts.limit ?? 40
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new BuddhistError("limit must be between 1 and 100")
  const offset = opts.offset ?? 0
  if (!Number.isInteger(offset) || offset < 0) throw new BuddhistError("offset must be 0 or more")
  const data = await getJson(`${SUTTACENTRAL}/api/suttaplex/${c.id}?lang=en`, "SuttaCentral")
  if (!Array.isArray(data)) throw new BuddhistError("SuttaCentral returned no sutta list")
  const entries = (data as SuttaplexEntry[]).filter(
    (e) => e.uid && e.uid !== c.id && e.type !== "branch" && e.acronym
  )
  if (!entries.length) throw new BuddhistError(`SuttaCentral returned no suttas for ${c.id}`)
  const total = entries.length
  const page = entries.slice(offset, offset + limit)
  if (!page.length) {
    return `No suttas at offset ${offset} in ${c.name} (${c.id}) — ${total} total.\nUse a smaller offset.`
  }
  const lines = [
    `${c.name} (${c.id}) — ${c.desc}. ${total} suttas. Showing ${offset + 1}–${offset + page.length}.`,
    "",
  ]
  for (const e of page) {
    const acronym = cleanText(e.acronym)
    const title = cleanText(e.translated_title ?? e.original_title ?? "")
    lines.push(`${String(e.uid)} — ${acronym}${title ? ` — ${title}` : ""}`)
  }
  if (offset + page.length < total) {
    lines.push("", `More suttas follow: call list_suttas again with offset=${offset + page.length}.`)
  }
  lines.push("", "Call get_sutta with a sutta id to read it in Bhikkhu Sujato's English translation.")
  return lines.join("\n")
}

export async function getSutta(opts: { uid: string }): Promise<string> {
  const uid = (opts.uid ?? "").trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9.-]{1,24}$/.test(uid) || uid.includes("..")) {
    throw new BuddhistError("uid must be a SuttaCentral sutta id such as dn1, mn1, sn1.1, an1.1 or dhp1-20")
  }
  const info = (await getJson(`${SUTTACENTRAL}/api/suttas/${uid}?lang=en`, "SuttaCentral")) as SuttaInfo
  const bilara = (await getJson(`${SUTTACENTRAL}/api/bilarasuttas/${uid}/sujato?lang=en`, "SuttaCentral")) as Bilara
  if (
    bilara.msg ||
    !bilara.translation_text ||
    !Array.isArray(bilara.keys_order) ||
    bilara.keys_order.length === 0
  ) {
    throw new BuddhistError(
      `Sutta "${uid}" was not found on SuttaCentral. Use list_suttas to find a valid sutta id, or try dhp1-20.`
    )
  }
  const blocks: string[] = []
  let para = ""
  const flush = () => {
    const t = para.replace(/\s+/g, " ").trim()
    if (t) blocks.push(t)
    para = ""
  }
  for (const key of bilara.keys_order) {
    const seg = bilara.translation_text[key]
    if (typeof seg !== "string" || !seg.trim()) continue
    if (/:0(?:\.\d+)?$/.test(key)) {
      flush()
      blocks.push(seg.replace(/\s+/g, " ").trim())
    } else {
      if (para && /:\d+\.1$/.test(key)) flush()
      para += seg
    }
  }
  flush()
  if (!blocks.length) throw new BuddhistError(`SuttaCentral returned no English text for "${uid}"`)
  const sp = info.suttaplex ?? {}
  const acronym = cleanText(sp.acronym) || uid.toUpperCase()
  const title = cleanText(sp.translated_title ?? sp.original_title ?? sp.root_name ?? info.translation?.title ?? "")
  let body = blocks.join("\n\n")
  if (body.length > MAX_TEXT) {
    body = `${body.slice(0, MAX_TEXT)}\n\n… [truncated: ${body.length} characters total; read a shorter sutta or chapter]`
  }
  return [
    `# ${acronym}${title ? ` — ${title}` : ""}`,
    "Translation: Bhikkhu Sujato (SuttaCentral)",
    `Source: ${SUTTACENTRAL}/${uid}/en/sujato`,
    "",
    body,
  ].join("\n")
}
