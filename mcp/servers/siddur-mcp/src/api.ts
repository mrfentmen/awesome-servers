/**
 * Jewish siddur (prayer book) texts — Sefaria's public API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://www.sefaria.org/api/index/Siddur%20Ashkenaz (and Siddur Sefard, Siddur Edot HaMizrach)
 *   https://www.sefaria.org/api/texts/<ref>?context=0                 (English + Hebrew)
 *   https://www.sefaria.org/api/v3/texts/<ref>?return_format=text_only&version=english|hebrew (fallback)
 */
const BASE = "https://www.sefaria.org"
const UA = "awesome-servers-mcp/1.0 (siddur-mcp)"
const MAX_TEXT = 14000

export class SiddurError extends Error {}

export interface Siddur {
  id: string
  title: string
  note: string
}

export const SIDDURIM: Siddur[] = [
  {
    id: "ashkenaz",
    title: "Siddur Ashkenaz",
    note: "Ashkenazi rite: weekday, Shabbat, festival and life-cycle prayers.",
  },
  {
    id: "sefard",
    title: "Siddur Sefard",
    note: "Sefardic rite: weekday, Shabbat and festival prayers.",
  },
  {
    id: "edot-hamizrach",
    title: "Siddur Edot HaMizrach",
    note: "Edot HaMizrach (Middle Eastern and North African rite) prayers.",
  },
]

interface RawNode {
  title?: string
  nodes?: RawNode[]
}

export interface Leaf {
  ref: string
  path: string[]
  title: string
}

export interface SectionNode {
  title: string
  path: string[]
  children: SectionNode[] | null
}

interface SiddurIndex {
  siddur: Siddur
  root: SectionNode
  leaves: Leaf[]
}

const cache = new Map<string, unknown>()
const textCache = new Map<string, { en: string[]; he: string[] }>()

export function resetCache(): void {
  cache.clear()
  textCache.clear()
}

export function findSiddur(id: string): Siddur {
  const key = (id ?? "")
    .trim()
    .toLowerCase()
    .replace(/^siddur\s+/, "")
    .replace(/[\s_]+/g, "-")
  const found = SIDDURIM.find((s) => s.id === key)
  if (!found) {
    throw new SiddurError(`Unknown siddur "${id}". Use one of: ${SIDDURIM.map((s) => s.id).join(", ")}.`)
  }
  return found
}

async function request(url: string): Promise<Response> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new SiddurError("Sefaria request timed out")
    throw new SiddurError(`Sefaria request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function getJson(path: string): Promise<Record<string, unknown>> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit) return hit as Record<string, unknown>
  const res = await request(url)
  if (!res.ok) throw new SiddurError(`Sefaria responded HTTP ${res.status}`)
  let data: unknown
  try {
    data = await res.json()
  } catch {
    throw new SiddurError("Sefaria returned invalid JSON")
  }
  if (!data || typeof data !== "object") throw new SiddurError("Sefaria returned an empty reply")
  cache.set(url, data)
  return data as Record<string, unknown>
}

function countLeaves(node: SectionNode): number {
  if (!node.children) return 1
  return node.children.reduce((sum, child) => sum + countLeaves(child), 0)
}

async function loadIndex(siddur: Siddur): Promise<SiddurIndex> {
  const key = `index:${siddur.id}`
  const hit = cache.get(key)
  if (hit) return hit as SiddurIndex
  const data = await getJson(`/api/index/${encodeURIComponent(siddur.title)}`)
  const schema = (data.schema && typeof data.schema === "object" ? data.schema : data) as RawNode
  if (!Array.isArray(schema.nodes) || schema.nodes.length === 0) {
    throw new SiddurError(`Sefaria returned no section list for ${siddur.title}`)
  }
  const rootTitle = (schema.title ?? "").trim() || siddur.title
  const leaves: Leaf[] = []
  const walk = (raw: RawNode, parentPath: string[]): SectionNode => {
    const title = (raw.title ?? "").trim()
    if (!title) throw new SiddurError(`Sefaria index for ${siddur.title} has an entry without a title`)
    const path = [...parentPath, title]
    const kids = Array.isArray(raw.nodes) ? raw.nodes : []
    if (kids.length === 0) {
      leaves.push({ ref: path.join(", "), path, title })
      return { title, path, children: null }
    }
    return { title, path, children: kids.map((kid) => walk(kid, path)) }
  }
  const root: SectionNode = {
    title: rootTitle,
    path: [rootTitle],
    children: schema.nodes.map((node) => walk(node, [rootTitle])),
  }
  const index: SiddurIndex = { siddur, root, leaves }
  cache.set(key, index)
  return index
}

function flatten(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value] : []
  if (Array.isArray(value)) return value.flatMap((item) => flatten(item))
  return []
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

function cleanLines(value: unknown): string[] {
  return flatten(value)
    .flatMap((segment) => segment.split(/\n+/))
    .map((line) => decodeEntities(line.replace(/<[^>]*>/g, " ")).replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0)
}

async function fetchV3(ref: string, language: "english" | "hebrew"): Promise<string[]> {
  const url = `${BASE}/api/v3/texts/${encodeURIComponent(ref)}?return_format=text_only&version=${language}`
  try {
    const res = await request(url)
    if (!res.ok) return []
    const data = (await res.json()) as { versions?: Array<{ text?: unknown }> }
    if (!Array.isArray(data.versions)) return []
    return data.versions.flatMap((v) => cleanLines(v.text))
  } catch (e) {
    if (e instanceof SiddurError) return []
    return []
  }
}

async function fetchPrayerText(ref: string): Promise<{ en: string[]; he: string[] }> {
  const hit = textCache.get(ref)
  if (hit) return hit
  let en: string[] = []
  let he: string[] = []
  let v1Error = ""
  const url = `${BASE}/api/texts/${encodeURIComponent(ref)}?context=0`
  try {
    const res = await request(url)
    if (res.ok) {
      const data = (await res.json()) as { text?: unknown; he?: unknown }
      en = cleanLines(data.text)
      he = cleanLines(data.he)
    } else {
      v1Error = `HTTP ${res.status}`
    }
  } catch (e) {
    v1Error = e instanceof Error ? e.message : String(e)
  }
  if (en.length === 0 && he.length === 0) {
    en = await fetchV3(ref, "english")
    he = await fetchV3(ref, "hebrew")
  }
  if (en.length === 0 && he.length === 0) {
    throw new SiddurError(
      v1Error
        ? `Sefaria could not load "${ref}" (${v1Error}).`
        : `Sefaria has no text indexed for this prayer ("${ref}") in this edition.`
    )
  }
  const value = { en, he }
  textCache.set(ref, value)
  return value
}

export async function listSections(opts: { siddur?: string; section?: string }): Promise<string> {
  const siddur = findSiddur(opts.siddur ?? "ashkenaz")
  const index = await loadIndex(siddur)
  const sectionRaw = (opts.section ?? "").trim()
  if (!sectionRaw) {
    const lines = [`${index.root.title} — ${index.leaves.length} prayers`, "", "Sections:"]
    for (const child of index.root.children ?? []) {
      lines.push(child.children ? `- ${child.title} — ${countLeaves(child)} prayers` : `- ${child.title}`)
    }
    lines.push(
      "",
      'Pass section="<name>" to see sub-sections (you can give a comma-separated path, e.g. "Weekday, Shacharit").',
      "Use find_prayer to search prayer titles, or get_prayer with a full ref to read one."
    )
    return lines.join("\n")
  }
  if (sectionRaw.length > 160) throw new SiddurError("section must be 160 characters or fewer")
  const segments = sectionRaw.split(",").map((s) => s.trim()).filter(Boolean)
  let current: SectionNode = index.root
  for (const segment of segments) {
    if (current === index.root && segment.toLowerCase() === index.root.title.toLowerCase()) continue
    if (!current.children || current.children.length === 0) {
      const ref = current.path.join(", ")
      return `"${ref}" is a single prayer, not a section.\nRead it with get_prayer({ ref: "${ref}" }).`
    }
    const next = current.children.find((c) => c.title.toLowerCase() === segment.toLowerCase())
    if (!next && current === index.root && segment.toLowerCase() === siddur.title.toLowerCase()) continue
    if (!next) {
      const names = current.children.slice(0, 12).map((c) => c.title).join(", ")
      const more = current.children.length > 12 ? ", …" : ""
      throw new SiddurError(
        `No section "${segment}" under ${current.path.join(" › ")}. Available: ${names}${more}`
      )
    }
    current = next
  }
  if (!current.children) {
    const ref = current.path.join(", ")
    return `"${ref}" is a single prayer, not a section.\nRead it with get_prayer({ ref: "${ref}" }).`
  }
  const crumbs = current === index.root ? index.root.title : `${index.root.title} › ${current.path.slice(1).join(" › ")}`
  const lines = [`${crumbs} — ${countLeaves(current)} prayers`, ""]
  for (const child of current.children) {
    lines.push(child.children ? `- ${child.title} — ${countLeaves(child)} prayers` : `- ${child.title}`)
  }
  const relative = current.path.slice(1).join(", ")
  lines.push(
    "",
    current.children.some((c) => c.children)
      ? `Pass section="${relative ? `${relative}, ` : ""}<name>" for deeper sections. Use get_prayer({ ref }) to read a prayer.`
      : "Use get_prayer({ ref }) to read a prayer."
  )
  return lines.join("\n")
}

export async function findPrayer(opts: { query: string; siddur?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 80) throw new SiddurError("query must be 2 to 80 characters")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 25) throw new SiddurError("limit must be between 1 and 25")
  const targets = opts.siddur ? [findSiddur(opts.siddur)] : SIDDURIM
  const tokens = query.toLowerCase().split(" ").filter(Boolean)
  const hits: Array<{ leaf: Leaf; rank: number }> = []
  let total = 0
  for (const target of targets) {
    const index = await loadIndex(target)
    for (const leaf of index.leaves) {
      const hay = leaf.ref.toLowerCase()
      if (!tokens.every((t) => hay.includes(t))) continue
      const titleHay = leaf.title.toLowerCase()
      const rank = tokens.every((t) => titleHay.includes(t)) ? 0 : 1
      hits.push({ leaf, rank })
      total += 1
    }
  }
  hits.sort((a, b) => a.rank - b.rank || a.leaf.ref.localeCompare(b.leaf.ref))
  const scope = opts.siddur ? targets[0].title : "all three siddurim"
  if (hits.length === 0) {
    return `No prayer titles match "${query}" in ${scope}.\nTry a shorter word such as "modeh", "shacharit" or "kaddish".`
  }
  const shown = hits.slice(0, limit)
  const lines = [`Prayers matching "${query}" in ${scope} — showing ${shown.length} of ${total}`, ""]
  for (const hit of shown) lines.push(`- ${hit.leaf.ref}`)
  lines.push("", "Read one with get_prayer({ ref }).")
  return lines.join("\n")
}

export async function getPrayer(opts: { ref: string; siddur?: string }): Promise<string> {
  const raw = (opts.ref ?? "").replace(/\s+/g, " ").replace(/\s*,\s*/g, ", ").trim()
  if (raw.length < 3 || raw.length > 400) throw new SiddurError("ref must be 3 to 400 characters")
  const lower = raw.toLowerCase()
  const fromPrefix = SIDDURIM.find((s) => lower === s.title.toLowerCase() || lower.startsWith(`${s.title.toLowerCase()},`))
  const siddur = fromPrefix ?? findSiddur(opts.siddur ?? "ashkenaz")
  const index = await loadIndex(siddur)
  const full = fromPrefix ? raw : `${siddur.title}, ${raw}`
  const leaf = index.leaves.find((l) => l.ref.toLowerCase() === full.toLowerCase())
  if (!leaf) {
    const last = raw.split(",").pop()?.trim().toLowerCase() ?? ""
    const words = last.split(/\s+/).filter((w) => w.length >= 3)
    const suggestions = index.leaves
      .filter((l) => words.length > 0 && words.some((w) => l.ref.toLowerCase().includes(w)))
      .slice(0, 5)
      .map((l) => l.ref)
    const hint = suggestions.length ? `\nClose matches:\n${suggestions.map((s) => `- ${s}`).join("\n")}` : "\nUse find_prayer to search by title."
    throw new SiddurError(`Prayer "${raw}" was not found in ${siddur.title}.${hint}`)
  }
  const { en, he } = await fetchPrayerText(leaf.ref)
  const lines = [`# ${leaf.title}`, `Ref: ${leaf.ref}`, ""]
  if (he.length) lines.push("Hebrew:", he.join("\n"), "")
  if (en.length) lines.push("English:", en.join("\n"))
  else lines.push("English: (no English translation in this edition)")
  let out = lines.join("\n").trim()
  if (out.length > MAX_TEXT) out = `${out.slice(0, MAX_TEXT)}\n\n… [truncated: ${out.length} characters total]`
  return out
}
