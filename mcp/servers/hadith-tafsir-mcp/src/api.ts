/**
 * Hadith and Quran tafsir — two keyless public sources.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions.json
 *   https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/:edition.min.json
 *   https://api.quran.com/api/v4/resources/tafsirs
 *   https://api.quran.com/api/v4/tafsirs/:id/by_ayah/:surah:ayah
 */
const HADITH_CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1"
const QURAN_API = "https://api.quran.com/api/v4"
const UA = "awesome-servers-mcp/1.0 (hadith-tafsir-mcp)"
const MAX_TEXT = 18000
const DEFAULT_TAFSIR = 169

export class HadithError extends Error {}

interface EditionCollection {
  name?: string
  language?: string
}

interface EditionEntry {
  name?: string
  collection?: EditionCollection[]
}

interface CollectionInfo {
  slug: string
  name: string
  edition: string
}

interface Hadith {
  hadithnumber: number
  arabicnumber?: number
  text: string
}

interface HadithEdition {
  metadata?: { name?: string }
  hadiths?: Hadith[]
}

interface LoadedEdition {
  info: CollectionInfo
  name: string
  hadiths: Hadith[]
}

interface TafsirResource {
  id: number
  name: string
  author_name?: string
  language_name?: string
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson(url: string, label: string, timeoutMs = 25000): Promise<unknown> {
  const hit = cache.get(url)
  if (hit) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new HadithError(`${label} responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new HadithError(`${label} returned invalid JSON`)
    }
    if (!data || typeof data !== "object") throw new HadithError(`${label} returned an empty reply`)
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof HadithError) throw e
    if ((e as Error).name === "AbortError") throw new HadithError(`${label} request timed out`)
    throw new HadithError(`${label} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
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

function htmlToText(html: string): string {
  const withBreaks = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\s*br\s*\/?[^>]*>/gi, "\n")
    .replace(/<\s*\/\s*(?:p|div|h[1-6]|li|tr|blockquote)\s*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
  return decodeEntities(withBreaks)
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function oneLine(text: string): string {
  return htmlToText(text).replace(/\s+/g, " ").trim()
}

async function loadEditions(): Promise<Record<string, CollectionInfo>> {
  const raw = (await getJson(`${HADITH_CDN}/editions.json`, "hadith CDN")) as Record<string, EditionEntry>
  const out: Record<string, CollectionInfo> = {}
  for (const [slug, entry] of Object.entries(raw)) {
    if (!entry || typeof entry !== "object" || typeof entry.name !== "string") continue
    const eng = Array.isArray(entry.collection)
      ? entry.collection.find((c) => c && c.language === "English" && typeof c.name === "string")
      : undefined
    if (!eng || typeof eng.name !== "string") continue
    out[slug] = { slug, name: entry.name, edition: eng.name }
  }
  if (Object.keys(out).length === 0) throw new HadithError("hadith CDN returned no English collections")
  return out
}

export async function listHadithCollections(): Promise<string> {
  const editions = await loadEditions()
  const slugs = Object.keys(editions).sort()
  const lines = [`Hadith collections on the fawazahmed0 hadith API — ${slugs.length} English collections`, ""]
  for (const slug of slugs) {
    const info = editions[slug]
    lines.push(`${slug} — ${info.name} (English edition: ${info.edition})`)
  }
  lines.push(
    "",
    'Use get_hadith with a collection id and hadith number, or search_hadith with a word or phrase. Example: collection="bukhari", number=1.'
  )
  return lines.join("\n")
}

async function loadEdition(slugInput: string): Promise<LoadedEdition> {
  const slug = (slugInput ?? "").trim().toLowerCase()
  const editions = await loadEditions()
  const info = editions[slug]
  if (!info) {
    throw new HadithError(
      `Unknown hadith collection "${slugInput}". Use list_hadith_collections to see the ids: ${Object.keys(editions).sort().join(", ")}.`
    )
  }
  const data = (await getJson(`${HADITH_CDN}/editions/${info.edition}.min.json`, "hadith CDN", 30000)) as HadithEdition
  if (!Array.isArray(data.hadiths)) throw new HadithError(`hadith CDN returned no hadiths for ${info.name}`)
  return { info, name: data.metadata?.name || info.name, hadiths: data.hadiths }
}

export async function getHadith(opts: { collection: string; number: number }): Promise<string> {
  const number = opts.number
  if (!Number.isInteger(number) || number < 1 || number > 20000) {
    throw new HadithError("number must be an integer between 1 and 20000")
  }
  const { info, name, hadiths } = await loadEdition(opts.collection)
  const hadith = hadiths.find((h) => h.hadithnumber === number)
  if (!hadith) {
    throw new HadithError(
      `Hadith ${number} was not found in ${name}. Numbering has gaps in some collections; use search_hadith to find a hadith.`
    )
  }
  let text = oneLine(hadith.text)
  if (!text) throw new HadithError(`hadith CDN returned empty text for ${name} ${number}`)
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
  }
  return [
    `# ${name} — Hadith ${number}`,
    `Collection: ${info.slug} (${info.edition})`,
    `Source: ${HADITH_CDN}/editions/${info.edition}.min.json`,
    "",
    text,
  ].join("\n")
}

export async function searchHadith(opts: { query: string; collection?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 100) throw new HadithError("query must be 2 to 100 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new HadithError("limit must be between 1 and 20")
  const collection = (opts.collection ?? "bukhari").trim().toLowerCase()
  const { name, hadiths } = await loadEdition(collection)
  const tokens = query.toLowerCase().split(" ").filter(Boolean)
  const matches: Array<{ number: number; text: string }> = []
  for (const h of hadiths) {
    const text = oneLine(h.text)
    if (!text) continue
    const lower = text.toLowerCase()
    if (tokens.every((t) => lower.includes(t))) matches.push({ number: h.hadithnumber, text })
  }
  if (!matches.length) {
    return `No matches for "${query}" in ${name}.\nTry another word, or another collection (see list_hadith_collections; this search covers one collection at a time).`
  }
  const lines = [`Matches for "${query}" in ${name} — showing ${Math.min(limit, matches.length)} of ${matches.length}`, ""]
  for (const m of matches.slice(0, limit)) {
    const lower = m.text.toLowerCase()
    const first = tokens[0]
    const at = lower.indexOf(first)
    const start = Math.max(0, at - 140)
    const end = Math.min(m.text.length, at + 200)
    const snippet = `${start > 0 ? "…" : ""}${m.text.slice(start, end)}${end < m.text.length ? "…" : ""}`
    lines.push(`- ${name} ${m.number}: "${snippet}"`)
  }
  lines.push(
    "",
    `Read a match in full with get_hadith: collection="${collection}" and number=<the hadith number>.`
  )
  return lines.join("\n")
}

export async function listTafsirs(): Promise<string> {
  const data = (await getJson(`${QURAN_API}/resources/tafsirs`, "quran.com")) as { tafsirs?: TafsirResource[] }
  const all = Array.isArray(data.tafsirs) ? data.tafsirs : []
  const english = all.filter((t) => typeof t.language_name === "string" && t.language_name.toLowerCase() === "english")
  if (!english.length) throw new HadithError("quran.com returned no English tafsirs")
  const lines = [`Quran.com tafsirs in English — ${english.length} of ${all.length} tafsirs`, ""]
  for (const t of english) {
    lines.push(`${t.id} — ${t.name}${t.author_name ? ` by ${t.author_name}` : ""}`)
  }
  lines.push("", `Default tafsir id: ${DEFAULT_TAFSIR}. Use get_tafsir with a verse key like 1:1 or 2:255.`)
  return lines.join("\n")
}

export async function getTafsir(opts: { verse_key: string; tafsir_id?: number }): Promise<string> {
  const key = (opts.verse_key ?? "").trim()
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(key)
  if (!m) throw new HadithError("verse_key must look like surah:ayah, for example 1:1 or 2:255")
  const surah = Number(m[1])
  const ayah = Number(m[2])
  if (surah < 1 || surah > 114) throw new HadithError("surah must be between 1 and 114")
  if (ayah < 1 || ayah > 286) throw new HadithError("ayah must be between 1 and 286")
  const tafsirId = opts.tafsir_id ?? DEFAULT_TAFSIR
  if (!Number.isInteger(tafsirId) || tafsirId < 1 || tafsirId > 1000) {
    throw new HadithError("tafsir_id must be an integer between 1 and 1000")
  }
  const url = `${QURAN_API}/tafsirs/${tafsirId}/by_ayah/${surah}:${ayah}`
  let data: { tafsir?: { text?: string; resource_name?: string; resource_id?: number } }
  try {
    data = (await getJson(url, "quran.com")) as typeof data
  } catch (e) {
    if (e instanceof HadithError && /HTTP 404/.test(e.message)) {
      throw new HadithError(
        `No tafsir found for Quran ${surah}:${ayah} with tafsir id ${tafsirId}. Check the verse key and use list_tafsirs for tafsir ids.`
      )
    }
    throw e
  }
  const raw = data.tafsir?.text ?? ""
  let text = htmlToText(raw)
  if (!text) {
    throw new HadithError(
      `No tafsir text returned for Quran ${surah}:${ayah} with tafsir id ${tafsirId}. Check the verse key and use list_tafsirs for tafsir ids.`
    )
  }
  if (text.length > MAX_TEXT) {
    text = `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; the full tafsir is at the source URL]`
  }
  const name = data.tafsir?.resource_name || `Tafsir ${tafsirId}`
  return [
    `# ${name} — Quran ${surah}:${ayah}`,
    `Tafsir id: ${tafsirId}`,
    `Source: ${url}`,
    "",
    text,
  ].join("\n")
}
