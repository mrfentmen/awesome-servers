/**
 * Shinto — sacred texts from the urantia.dev scriptures API and Shinto shrines
 * from OpenStreetMap (Overpass API + Nominatim geocoding).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://api.urantia.dev/scriptures/kojiki
 *   https://api.urantia.dev/scriptures/kojiki/:section
 *   https://api.urantia.dev/scriptures/shinto-oracles/1
 *   https://api.urantia.dev/works/search?q=...&work=:slug&limit=N&page=1
 *   https://overpass.openstreetmap.fr/api/interpreter (mirrors tried in order)
 *   https://nominatim.openstreetmap.org/search
 *
 * OSM data © OpenStreetMap contributors (ODbL).
 */
const BASE = "https://api.urantia.dev"
const UA = "awesome-servers-mcp/1.0 (shinto-mcp)"
const MAX_TEXT = 18000
const OVERPASS_ENDPOINTS = [
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
]
const NOMINATIM = "https://nominatim.openstreetmap.org/search"
const ATTRIBUTION = "Data © OpenStreetMap contributors (ODbL)."
const OSM_URL = "https://www.openstreetmap.org"

export class ShintoError extends Error {}

export interface ShintoText {
  slug: string
  title: string
  translator: string
  year: number
  divisions: number
  divisionLabel: string
  unitLabel: string
  note: string
}

export const TEXTS: ShintoText[] = [
  {
    slug: "kojiki",
    title: "Kojiki: Records of Ancient Matters",
    translator: "Basil Hall Chamberlain",
    year: 1882,
    divisions: 180,
    divisionLabel: "section",
    unitLabel: "paragraph",
    note: "Myths, legends and early history of Japan; the oldest surviving Japanese chronicle.",
  },
  {
    slug: "shinto-oracles",
    title: "Shinto Oracles",
    translator: "W. G. Aston",
    year: 1905,
    divisions: 1,
    divisionLabel: "collection",
    unitLabel: "oracle",
    note: "Fifteen oracles (norito) from Shinto: The Way of the Gods.",
  },
]

interface Division {
  division: number
  title: string | null
  passageCount?: number
}

interface Passage {
  ref: string
  division?: number
  divisionTitle?: string | null
  text: string
}

interface SearchRow {
  work?: { id?: string; title?: string }
  reference?: string
  text?: string
}

export interface OsmElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

interface NominatimHit {
  display_name?: string
  name?: string
  lat?: string
  lon?: string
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
    if (!res.ok) throw new ShintoError(`urantia.dev responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new ShintoError("urantia.dev returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new ShintoError("urantia.dev returned an empty reply")
    cache.set(url, data)
    return data as Record<string, unknown>
  } catch (e) {
    if (e instanceof ShintoError) throw e
    if ((e as Error).name === "AbortError") throw new ShintoError("urantia.dev request timed out")
    throw new ShintoError(`urantia.dev request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

export function findText(workId: string): ShintoText {
  const key = (workId ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-")
  const found = TEXTS.find((t) => t.slug === key)
  if (!found) {
    throw new ShintoError(`Unknown text "${workId}". Use list_texts to see the available ids: ${TEXTS.map((t) => t.slug).join(", ")}.`)
  }
  return found
}

export function listTexts(): string {
  const lines = [`Shinto texts on urantia.dev — ${TEXTS.length} texts`, ""]
  for (const t of TEXTS) {
    lines.push(`${t.slug} — ${t.title}`)
    lines.push(`  ${t.translator} (${t.year}) · ${t.divisions} ${t.divisionLabel}${t.divisions === 1 ? "" : "s"} · ${t.note}`)
  }
  lines.push("", 'Use get_text with a text id, then search_text to find a word or phrase. Use find_shrines or search_shrines for shrine locations.')
  return lines.join("\n")
}

function cleanText(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim()
}

export async function getText(opts: { work: string; division?: number }): Promise<string> {
  const text = findText(opts.work)
  if (text.slug === "shinto-oracles") {
    if (opts.division !== undefined && opts.division !== 1) {
      throw new ShintoError("Shinto Oracles has 1 collection; call get_text with work=\"shinto-oracles\" and no division.")
    }
    const data = await getJson("/scriptures/shinto-oracles/1")
    const body = data.data as { passages?: Passage[] } | undefined
    const passages = body?.passages ?? []
    if (!passages.length) throw new ShintoError("urantia.dev returned no text for shinto-oracles")
    const blocks = passages.map((p) => `${p.ref} ${cleanText(p.text)}`)
    let joined = blocks.join("\n\n")
    if (joined.length > MAX_TEXT) joined = `${joined.slice(0, MAX_TEXT)}\n\n… [truncated: ${joined.length} characters total; use search_text to find passages]`
    return [`# ${text.title}`, `Translation: ${text.translator} (${text.year})`, `Source: ${BASE}/scriptures/shinto-oracles/1`, "", joined].join("\n")
  }

  const metaData = await getJson(`/scriptures/${text.slug}`)
  const meta = metaData.data as { divisions?: Division[]; passageCount?: number } | undefined
  const divisions = meta?.divisions ?? []
  if (opts.division === undefined) {
    const lines = [
      text.title,
      `${text.translator} (${text.year}) · ${divisions.length} sections · ${meta?.passageCount ?? 0} paragraphs`,
      "",
      "Sections:",
    ]
    for (const d of divisions) lines.push(`  ${d.division}${d.title ? ` — ${d.title}` : ""}`)
    lines.push("", 'Call get_text again with work="kojiki" and a section number (1-180).')
    const joined = lines.join("\n")
    return joined.length > MAX_TEXT ? `${joined.slice(0, MAX_TEXT)}\n\n… [truncated: ${joined.length} characters total]` : joined
  }
  const division = opts.division
  if (!Number.isInteger(division) || division < 1 || division > divisions.length) {
    throw new ShintoError(`section must be an integer between 1 and ${divisions.length} for ${text.slug}`)
  }
  const data = await getJson(`/scriptures/${text.slug}/${division}`)
  const body = data.data as { passages?: Passage[] } | undefined
  const passages = body?.passages ?? []
  if (!passages.length) throw new ShintoError(`urantia.dev returned no text for ${text.slug} ${division}`)
  const title = passages[0]?.divisionTitle || divisions[division - 1]?.title
  const blocks = passages.map((p) => `${p.ref} ${cleanText(p.text)}`)
  let joined = blocks.join("\n\n")
  if (joined.length > MAX_TEXT) joined = `${joined.slice(0, MAX_TEXT)}\n\n… [truncated: ${joined.length} characters total; use search_text to find passages]`
  return [`# ${text.title} — section ${division}${title ? `: ${title}` : ""}`, `Translation: ${text.translator} (${text.year})`, `Source: ${BASE}/scriptures/${text.slug}/${division}`, "", joined].join("\n")
}

export async function searchText(opts: { query: string; work?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").replace(/\s+/g, " ").trim()
  if (query.length < 2 || query.length > 100) throw new ShintoError("query must be 2 to 100 characters")
  const limit = opts.limit ?? 5
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new ShintoError("limit must be between 1 and 20")
  const targets = opts.work ? [findText(opts.work)] : TEXTS
  const rows: Array<{ work: ShintoText; reference: string; text: string }> = []
  let total = 0
  for (const target of targets) {
    const params = new URLSearchParams({ q: query, work: target.slug, limit: String(limit), page: "1" })
    const data = await getJson(`/works/search?${params.toString()}`)
    const list = (Array.isArray(data.data) ? data.data : []) as SearchRow[]
    const meta = data.meta as { total?: number } | undefined
    if (typeof meta?.total === "number") total += meta.total
    for (const row of list) {
      if (rows.length >= limit) break
      const body = cleanText(row.text)
      if (!body) continue
      rows.push({ work: target, reference: row.reference ?? "", text: body })
    }
  }
  const scope = opts.work ? targets[0].title : "the Kojiki and Shinto Oracles"
  if (!rows.length) return `No matches for "${query}" in ${scope}.\nTry another word or spelling, or omit work= to search both texts.`
  const lines = [`Matches for "${query}" in ${scope} — showing ${rows.length}${total ? ` of ${total}` : ""}`, ""]
  for (const row of rows) {
    const snippet = row.text.length > 320 ? `${row.text.slice(0, 319)}…` : row.text
    lines.push(`- ${row.work.title}, ${row.reference}: "${snippet}"`)
  }
  return lines.join("\n")
}

function assertCoords(lat: number, lon: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new ShintoError("lat must be between -90 and 90")
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new ShintoError("lon must be between -180 and 180")
}

function assertRadius(radius: number, fallback: number): number {
  const value = radius ?? fallback
  if (!Number.isFinite(value) || value < 50 || value > 10000) throw new ShintoError("radius_m must be between 50 and 10000")
  return Math.round(value)
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function elementCoords(el: OsmElement): { lat: number; lon: number } | null {
  if (typeof el.lat === "number" && typeof el.lon === "number") return { lat: el.lat, lon: el.lon }
  if (el.center && typeof el.center.lat === "number" && typeof el.center.lon === "number") return { lat: el.center.lat, lon: el.center.lon }
  return null
}

async function overpassPost(query: string): Promise<OsmElement[]> {
  const failures: string[] = []
  for (const endpoint of OVERPASS_ENDPOINTS) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 30000)
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", "user-agent": UA },
        body: `data=${encodeURIComponent(query)}`,
      })
      const body = await res.text()
      if (!res.ok) {
        failures.push(`${new URL(endpoint).hostname}: HTTP ${res.status}`)
        continue
      }
      let data: unknown
      try {
        data = JSON.parse(body)
      } catch {
        failures.push(`${new URL(endpoint).hostname}: not JSON`)
        continue
      }
      const elements = (data as { elements?: unknown }).elements
      if (!Array.isArray(elements)) {
        failures.push(`${new URL(endpoint).hostname}: missing elements`)
        continue
      }
      return elements as OsmElement[]
    } catch (e) {
      failures.push(`${new URL(endpoint).hostname}: ${(e as Error).name === "AbortError" ? "timed out" : (e as Error).message}`)
    } finally {
      clearTimeout(timer)
    }
  }
  throw new ShintoError(`Overpass request failed on all mirrors (${failures.join("; ")})`)
}

async function nominatimSearch(query: string): Promise<NominatimHit | null> {
  const url = new URL(NOMINATIM)
  url.searchParams.set("format", "jsonv2")
  url.searchParams.set("limit", "1")
  url.searchParams.set("q", query)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url.toString(), {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new ShintoError(`OpenStreetMap geocoder returned HTTP ${res.status}`)
    const data = (await res.json()) as unknown
    if (!Array.isArray(data) || !data.length) return null
    return data[0] as NominatimHit
  } catch (e) {
    if (e instanceof ShintoError) throw e
    if ((e as Error).name === "AbortError") throw new ShintoError("OpenStreetMap geocoder request timed out")
    throw new ShintoError(`OpenStreetMap geocoder request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function shrineName(el: OsmElement): string {
  const tags = el.tags ?? {}
  return (
    tags.name?.trim() ||
    tags["name:en"]?.trim() ||
    tags["name:ja"]?.trim() ||
    tags["name:ja-Hira"]?.trim() ||
    "(unnamed shrine)"
  )
}

function addressOf(tags: Record<string, string>): string {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ")
  const parts = [street, tags["addr:city"] ?? tags["addr:town"] ?? tags["addr:village"], tags["addr:state"], tags["addr:postcode"]]
  return parts.filter((p) => p && p.trim().length > 0).join(", ")
}

function shrineLines(el: OsmElement, index: number, distance: number): string[] {
  const tags = el.tags ?? {}
  const coords = elementCoords(el)
  const lines = [`${index}. ${shrineName(el)} — ${Math.round(distance)} m`]
  const info: string[] = [`${el.type}/${el.id}`]
  if (tags.denomination) info.push(tags.denomination)
  lines.push(`   ${info.join(" · ")}`)
  const address = addressOf(tags)
  if (address) lines.push(`   Address: ${address}`)
  const contact: string[] = []
  if (tags.website || tags["contact:website"]) contact.push(`Website: ${tags.website ?? tags["contact:website"]}`)
  if (tags.phone || tags["contact:phone"]) contact.push(`Phone: ${tags.phone ?? tags["contact:phone"]}`)
  if (contact.length) lines.push(`   ${contact.join(" · ")}`)
  if (coords) lines.push(`   ${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)} · ${OSM_URL}/${el.type}/${el.id}`)
  return lines
}

async function nearbyShrines(lat: number, lon: number, radius: number, limit: number): Promise<string[]> {
  const query = `[out:json][timeout:25];nwr["amenity"="place_of_worship"]["religion"="shinto"](around:${radius},${lat},${lon});out center 300;`
  const elements = await overpassPost(query)
  const withDistance: Array<{ el: OsmElement; distance: number }> = []
  for (const el of elements) {
    const coords = elementCoords(el)
    if (!coords) continue
    withDistance.push({ el, distance: haversine(lat, lon, coords.lat, coords.lon) })
  }
  withDistance.sort((a, b) => a.distance - b.distance)
  const shown = withDistance.slice(0, limit)
  const lines = [`Shinto shrines within ${radius} m of ${lat}, ${lon} — ${withDistance.length} mapped, showing ${shown.length} nearest`]
  if (!shown.length) {
    lines.push("", "No Shinto shrine matched. Try a larger radius or different coordinates.", ATTRIBUTION)
    return lines
  }
  lines.push("")
  shown.forEach((item, i) => lines.push(...shrineLines(item.el, i + 1, item.distance)))
  lines.push("", ATTRIBUTION)
  return lines
}

export async function findShrines(opts: { lat: number; lon: number; radius_m?: number; limit?: number }): Promise<string> {
  assertCoords(opts.lat, opts.lon)
  const radius = assertRadius(opts.radius_m ?? 1000, 1000)
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 15), 1), 50)
  return (await nearbyShrines(opts.lat, opts.lon, radius, limit)).join("\n")
}

export async function searchShrines(opts: { place: string; radius_m?: number; limit?: number }): Promise<string> {
  const place = (opts.place ?? "").trim()
  if (place.length < 2 || place.length > 120) throw new ShintoError("place must be 2 to 120 characters")
  const radius = assertRadius(opts.radius_m ?? 3000, 3000)
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 15), 1), 50)
  const hit = await nominatimSearch(place)
  const lat = hit ? Number(hit.lat) : NaN
  const lon = hit ? Number(hit.lon) : NaN
  if (!hit || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return `No place found for "${place}". Try a more specific name, e.g. "Fushimi Inari, Kyoto" or "Kyoto, Japan".`
  }
  assertCoords(lat, lon)
  const display = cleanText(hit.display_name || hit.name || place)
  const lines = await nearbyShrines(lat, lon, radius, limit)
  return [`Around ${display} (${lat.toFixed(5)}, ${lon.toFixed(5)})`, "", ...lines].join("\n")
}
