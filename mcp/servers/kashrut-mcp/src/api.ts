/**
 * Kashrut (Jewish dietary law) texts — Sefaria's public API — and food label
 * checks — Open Food Facts. Keyless: no signup, no API key, no env vars.
 *
 * Sources:
 *   https://www.sefaria.org/api/v3/texts/Mishneh%20Torah%2C%20Forbidden%20Foods.N?return_format=text_only&version=english
 *   https://www.sefaria.org/api/v3/texts/Mishneh%20Torah%2C%20Forbidden%20Foods.N.M?return_format=text_only&version=english
 *   https://world.openfoodfacts.org/api/v2/product/<barcode>.json
 */
const BASE = "https://www.sefaria.org"
const OFF_API = "https://world.openfoodfacts.org/api/v2/product"
const UA = "awesome-servers-mcp/1.0 (kashrut-mcp)"
const BOOK = "Mishneh Torah, Forbidden Foods"
const CHAPTERS = 17
const MAX_TEXT = 18000

export class KashrutError extends Error {}

export interface Topic {
  chapter: number
  title: string
  note: string
}

export const TOPICS: Topic[] = [
  { chapter: 1, title: "Forbidden species and kosher signs", note: "Signs that separate permitted animals, birds, fish and locusts from forbidden ones." },
  { chapter: 2, title: "Signs of permitted animals", note: "Signs of permitted animals." },
  { chapter: 3, title: "Food from forbidden species", note: "Food that comes from a forbidden species." },
  { chapter: 4, title: "Neveilah and tereifot", note: "Neveilah (carrion) and tereifot (animals with a fatal defect)." },
  { chapter: 5, title: "A limb from a living animal", note: "A limb taken from a living animal." },
  { chapter: 6, title: "Blood", note: "The prohibition of blood." },
  { chapter: 7, title: "Forbidden fat (chelev)", note: "Forbidden fat (chelev)." },
  { chapter: 8, title: "The sciatic nerve (gid ha-nasheh)", note: "The sciatic nerve (gid ha-nasheh)." },
  { chapter: 9, title: "Meat and milk", note: "Meat and milk." },
  { chapter: 10, title: "Chadash, kilai ha-kerem, tevel and orlah", note: "New grain, mixed seeds in a vineyard, untithed produce and fruit of a young tree." },
  { chapter: 11, title: "Wine libation to idolatry", note: "Wine poured as a libation to idolatry." },
  { chapter: 12, title: "Gentile touching wine", note: "Wine touched by a non-Jew." },
  { chapter: 13, title: "Wine in a gentile's courtyard", note: "Wine kept in a non-Jew's courtyard." },
  { chapter: 14, title: "Minimum measure", note: "Minimum measure of a prohibition (an olive's bulk)." },
  { chapter: 15, title: "Mixtures: flavor and bitul", note: "Mixtures: flavor and nullification (bitul)." },
  { chapter: 16, title: "Mixtures: leavening, spices and important foods", note: "Mixtures: leavening, spices and important foods." },
  { chapter: 17, title: "Kashering utensils", note: "Kashering utensils." },
]

const cache = new Map<string, string[]>()

export function resetCache(): void {
  cache.clear()
}

function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim()
}

function flattenText(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value] : []
  if (Array.isArray(value)) return value.flatMap((item) => flattenText(item))
  return []
}

async function fetchRefText(ref: string): Promise<string[] | null> {
  const url = `${BASE}/api/v3/texts/${encodeURIComponent(ref)}?return_format=text_only&version=english`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (res.status === 404) return null
    if (!res.ok) throw new KashrutError(`Sefaria responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new KashrutError("Sefaria returned invalid JSON")
    }
    const versions = (data as { versions?: Array<{ text?: unknown }> }).versions
    if (!Array.isArray(versions) || versions.length === 0) return null
    const items = versions.flatMap((v) => flattenText(v.text)).map(cleanText).filter((t) => t.length > 0)
    return items.length ? items : null
  } catch (e) {
    if (e instanceof KashrutError) throw e
    if ((e as Error).name === "AbortError") throw new KashrutError("Sefaria request timed out")
    throw new KashrutError(`Sefaria request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function loadRef(ref: string): Promise<string[]> {
  const hit = cache.get(ref)
  if (hit) return hit
  const items = await fetchRefText(ref)
  if (!items) throw new KashrutError(`Sefaria has no English text for "${ref}".`)
  cache.set(ref, items)
  return items
}

function normalizeRef(input: string): { ref: string; chapter: number; halacha?: number } {
  const raw = (input ?? "").trim()
  if (raw.length < 1 || raw.length > 120) throw new KashrutError("ref must be 1 to 120 characters")
  let m = /^(\d+)(?:[:.](\d+))?$/.exec(raw)
  if (!m) {
    m = /^(?:mishneh\s+torah[,\s]+)?forbidden\s+foods[.\s]+(\d+)(?:[.:](\d+))?$/i.exec(raw)
  }
  if (!m) {
    throw new KashrutError('ref must look like "9" (chapter), "9:1" (chapter:halacha) or "Mishneh Torah, Forbidden Foods.9.1"')
  }
  const chapter = Number(m[1])
  const halacha = m[2] !== undefined ? Number(m[2]) : undefined
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > CHAPTERS) {
    throw new KashrutError(`chapter must be between 1 and ${CHAPTERS}`)
  }
  if (halacha !== undefined && (!Number.isInteger(halacha) || halacha < 1)) {
    throw new KashrutError("halacha must be a positive integer")
  }
  const ref = halacha === undefined ? `${BOOK}.${chapter}` : `${BOOK}.${chapter}.${halacha}`
  return { ref, chapter, halacha }
}

export function listTopics(): string {
  const lines = [`Mishneh Torah, Forbidden Foods (Hilchot Ma'achalot Asurot) — ${TOPICS.length} chapters`, ""]
  for (const topic of TOPICS) {
    lines.push(`${topic.chapter}. ${topic.title} — ${topic.note}`)
  }
  lines.push("", 'Read with get_text: ref "9" for a whole chapter, "9:1" for one halacha. Use search_kashrut to search the text, and check_product to check a food label by barcode.')
  return lines.join("\n")
}

export async function getText(opts: { ref: string }): Promise<string> {
  const parsed = normalizeRef(opts.ref)
  const topic = TOPICS[parsed.chapter - 1]
  const items = await loadRef(parsed.ref)
  const source = `${BASE}/${encodeURIComponent(parsed.ref)}`
  const lines: string[] = []
  if (parsed.halacha === undefined) {
    lines.push(`Mishneh Torah, Forbidden Foods — Chapter ${parsed.chapter}: ${topic.title}`)
    lines.push(`${items.length} halachot · ${topic.note}`)
    lines.push(`Source: ${source}`, "")
    items.forEach((item, i) => {
      lines.push(`${i + 1}. ${item}`, "")
    })
  } else {
    lines.push(`Mishneh Torah, Forbidden Foods ${parsed.chapter}:${parsed.halacha} — ${topic.title}`)
    lines.push(`Source: ${source}`, "", items.join("\n\n"))
  }
  let out = lines.join("\n").trim()
  if (out.length > MAX_TEXT) {
    out = `${out.slice(0, MAX_TEXT)}\n\n… [truncated: ${out.length} characters total; read one halacha with ref "${parsed.chapter}:<number>"]`
  }
  return out
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = next
      next += 1
      if (i >= items.length) return
      results[i] = await fn(items[i])
    }
  })
  await Promise.all(workers)
  return results
}

function makeSnippet(text: string, queryLower: string, tokens: string[]): string {
  const flat = text.replace(/\s+/g, " ").trim()
  const lower = flat.toLowerCase()
  let idx = lower.indexOf(queryLower)
  if (idx < 0) {
    for (const token of tokens) {
      const pos = lower.indexOf(token)
      if (pos >= 0 && (idx < 0 || pos < idx)) idx = pos
    }
  }
  if (idx < 0) idx = 0
  const start = Math.max(0, idx - 80)
  const end = Math.min(flat.length, idx + 240)
  const piece = flat.slice(start, end).trim()
  return `${start > 0 ? "…" : ""}${piece}${end < flat.length ? "…" : ""}`
}

export async function searchKashrut(opts: { query: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 80) throw new KashrutError("query must be 2 to 80 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new KashrutError("limit must be between 1 and 20")
  const chapterNums = Array.from({ length: CHAPTERS }, (_, i) => i + 1)
  const chapters = await mapLimit(chapterNums, 5, async (ch) => ({ ch, items: await loadRef(`${BOOK}.${ch}`) }))
  const queryLower = query.toLowerCase()
  const tokens = queryLower.split(" ").filter(Boolean)
  const hits: Array<{ ch: number; n: number; text: string; rank: number }> = []
  let totalHalachot = 0
  for (const { ch, items } of chapters) {
    for (let i = 0; i < items.length; i += 1) {
      totalHalachot += 1
      const text = items[i]
      const lower = text.toLowerCase()
      if (!tokens.every((t) => lower.includes(t))) continue
      hits.push({ ch, n: i + 1, text, rank: lower.includes(queryLower) ? 0 : 1 })
    }
  }
  const scope = `Mishneh Torah, Forbidden Foods (${CHAPTERS} chapters, ${totalHalachot} halachot)`
  if (hits.length === 0) {
    return `No halachot matched "${query}" in ${scope}.\nTry a shorter or more general word, e.g. "milk", "blood" or "utensils".`
  }
  hits.sort((a, b) => a.rank - b.rank || a.ch - b.ch || a.n - b.n)
  const shown = hits.slice(0, limit)
  const lines = [`Matches for "${query}" in ${scope} — showing ${shown.length} of ${hits.length}`, ""]
  for (const hit of shown) {
    const topic = TOPICS[hit.ch - 1]
    lines.push(`- Forbidden Foods ${hit.ch}:${hit.n} (${topic.title}): "${makeSnippet(hit.text, queryLower, tokens)}"`)
  }
  lines.push("", 'Read a halacha in full with get_text({ ref: "<chapter>:<halacha>" }).')
  return lines.join("\n")
}

function cleanTag(tag: string): string {
  return tag.replace(/^[a-z]{2}:/i, "").replace(/-/g, " ").trim()
}

function fieldString(value: unknown): string {
  if (typeof value === "string") return value.replace(/\s+/g, " ").trim()
  if (Array.isArray(value)) return value.map((v) => String(v)).join(", ").trim()
  return ""
}

function notFoundMessage(code: string): string {
  return [
    `Barcode ${code} was not found in Open Food Facts.`,
    "Open Food Facts is a crowd-sourced database; a missing product says nothing about whether it is kosher. Check the package or the certifier.",
  ].join("\n")
}

export async function checkProduct(opts: { barcode: string }): Promise<string> {
  const code = (opts.barcode ?? "").trim().replace(/[\s-]+/g, "")
  if (!/^\d{6,14}$/.test(code)) throw new KashrutError("barcode must be 6 to 14 digits")
  const fields = [
    "product_name",
    "brands",
    "labels",
    "labels_tags",
    "ingredients_text",
    "allergens_tags",
    "categories_tags",
    "countries_tags",
    "quantity",
  ].join(",")
  const url = `${OFF_API}/${code}.json?fields=${fields}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  let data: Record<string, unknown>
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (res.status === 404) return notFoundMessage(code)
    if (!res.ok) throw new KashrutError(`Open Food Facts responded HTTP ${res.status}`)
    let parsed: unknown
    try {
      parsed = await res.json()
    } catch {
      throw new KashrutError("Open Food Facts returned invalid JSON")
    }
    if (!parsed || typeof parsed !== "object") throw new KashrutError("Open Food Facts returned an empty reply")
    data = parsed as Record<string, unknown>
  } catch (e) {
    if (e instanceof KashrutError) throw e
    if ((e as Error).name === "AbortError") throw new KashrutError("Open Food Facts request timed out")
    throw new KashrutError(`Open Food Facts request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
  const product = data.product as Record<string, unknown> | undefined
  if (data.status === 0 || !product) return notFoundMessage(code)

  const name = fieldString(product.product_name) || "(no product name listed)"
  const brands = fieldString(product.brands)
  const labels = fieldString(product.labels)
  const tagSource = Array.isArray(product.labels_tags) ? (product.labels_tags as unknown[]).map((t) => String(t)) : []
  const cleanTags = tagSource.map(cleanTag).filter(Boolean)
  const labelsDisplay = labels || (cleanTags.length ? cleanTags.join(", ") : "(none listed)")
  const labelSearch = `${labels} ${cleanTags.join(", ")}`.toLowerCase()
  const mentionsKosher = /(^|[^a-z])kosher([^a-z]|$)/.test(labelSearch) && !/non[- ]?kosher|not kosher/.test(labelSearch)
  const tagList = (value: unknown): string => {
    if (!Array.isArray(value)) return ""
    return value.map((t) => cleanTag(String(t))).filter(Boolean).join(", ")
  }
  const ingredients = fieldString(product.ingredients_text)
  const lines = [
    `Product: ${name}${brands ? ` (${brands})` : ""}`,
    `Barcode: ${code}`,
    mentionsKosher ? 'Kosher label: found (labels mention "Kosher")' : "Kosher label: not found in Open Food Facts labels",
    `All labels: ${labelsDisplay}`,
  ]
  if (ingredients) lines.push(`Ingredients: ${ingredients.length > 700 ? `${ingredients.slice(0, 699)}…` : ingredients}`)
  const allergens = tagList(product.allergens_tags)
  if (allergens) lines.push(`Allergens: ${allergens}`)
  const categories = tagList(product.categories_tags)
  if (categories) lines.push(`Categories: ${categories}`)
  const countries = tagList(product.countries_tags)
  if (countries) lines.push(`Countries: ${countries}`)
  const quantity = fieldString(product.quantity)
  if (quantity) lines.push(`Quantity: ${quantity}`)
  lines.push(`Open Food Facts: https://world.openfoodfacts.org/product/${code}`)
  lines.push(
    "",
    "Note: Open Food Facts is crowd-sourced. A Kosher label is not proof of kosher certification — check the hechsher (certifier) on the package."
  )
  return lines.join("\n")
}
