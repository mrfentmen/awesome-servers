/**
 * Places of worship from OpenStreetMap.
 *
 * Overpass API (three public mirrors, tried in order) for amenity=place_of_worship,
 * Nominatim for place-name geocoding. Keyless — no signup, no API key.
 * Data © OpenStreetMap contributors (ODbL).
 */
const OVERPASS_ENDPOINTS = [
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
]
const NOMINATIM = "https://nominatim.openstreetmap.org/search"
const UA = "awesome-servers-mcp/1.0 (worship-places-mcp)"
const ATTRIBUTION = "Data © OpenStreetMap contributors (ODbL)."
const OSM_URL = "https://www.openstreetmap.org"

export class PlacesError extends Error {}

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
  type?: string
  category?: string
  osm_type?: string
  osm_id?: number
}

function assertCoords(lat: number, lon: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new PlacesError("lat must be between -90 and 90")
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new PlacesError("lon must be between -180 and 180")
}

function assertRadius(radius: number, max: number): number {
  if (!Number.isFinite(radius) || radius < 50 || radius > max) {
    throw new PlacesError(`radius_m must be between 50 and ${max}`)
  }
  return Math.round(radius)
}

function assertTag(value: string, label: string): string {
  const cleaned = value.trim()
  if (!/^[A-Za-z0-9 _-]{1,40}$/.test(cleaned)) {
    throw new PlacesError(`${label} must use letters, numbers, spaces, _ or - (max 40 characters)`)
  }
  return cleaned
}

export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function elementCoords(el: OsmElement): { lat: number; lon: number } | null {
  if (typeof el.lat === "number" && typeof el.lon === "number") return { lat: el.lat, lon: el.lon }
  if (el.center && typeof el.center.lat === "number" && typeof el.center.lon === "number") {
    return { lat: el.center.lat, lon: el.center.lon }
  }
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
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          accept: "application/json",
          "user-agent": UA,
        },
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
  throw new PlacesError(`Overpass request failed on all mirrors (${failures.join("; ")})`)
}

async function nominatimSearch(query: string, limit: number): Promise<NominatimHit[]> {
  const url = new URL(NOMINATIM)
  url.searchParams.set("format", "jsonv2")
  url.searchParams.set("limit", String(limit))
  url.searchParams.set("q", query)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url.toString(), {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new PlacesError(`OpenStreetMap geocoder returned HTTP ${res.status}`)
    const data = (await res.json()) as unknown
    return Array.isArray(data) ? (data as NominatimHit[]) : []
  } catch (e) {
    if (e instanceof PlacesError) throw e
    if ((e as Error).name === "AbortError") throw new PlacesError("OpenStreetMap geocoder request timed out")
    throw new PlacesError(`OpenStreetMap geocoder request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function addressOf(tags: Record<string, string>): string {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ")
  const parts = [street, tags["addr:city"] ?? tags["addr:town"] ?? tags["addr:village"], tags["addr:state"], tags["addr:postcode"]]
  return parts.filter((p) => p && p.trim().length > 0).join(", ")
}

function placeTitle(el: OsmElement): string {
  const tags = el.tags ?? {}
  const name = tags.name?.trim()
  if (name) return name
  const faith = [tags.religion, tags.denomination].filter(Boolean).join(" / ")
  return faith ? `(unnamed — ${faith})` : "(unnamed place of worship)"
}

function placeLines(el: OsmElement, index: number, distance?: number): string[] {
  const tags = el.tags ?? {}
  const coords = elementCoords(el)
  const faith = [tags.religion, tags.denomination].filter(Boolean).join(" · ")
  const lines = [`${index}. ${placeTitle(el)}${distance !== undefined ? ` — ${Math.round(distance)} m` : ""}`]
  const info: string[] = []
  if (faith) info.push(faith)
  info.push(`${el.type}/${el.id}`)
  if (tags.amenity && tags.amenity !== "place_of_worship") info.push(`amenity=${tags.amenity}`)
  lines.push(`   ${info.join(" · ")}`)
  const address = addressOf(tags)
  if (address) lines.push(`   Address: ${address}`)
  const contact: string[] = []
  if (tags.phone || tags["contact:phone"]) contact.push(`Phone: ${tags.phone ?? tags["contact:phone"]}`)
  if (tags.website || tags["contact:website"]) contact.push(`Website: ${tags.website ?? tags["contact:website"]}`)
  if (tags.opening_hours) contact.push(`Hours: ${tags.opening_hours}`)
  if (contact.length > 0) lines.push(`   ${contact.join(" · ")}`)
  if (coords) lines.push(`   ${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)} · ${OSM_URL}/${el.type}/${el.id}`)
  return lines
}

function buildWorshipQuery(opts: {
  lat: number
  lon: number
  radius: number
  religion?: string
  denomination?: string
  outLimit: number
}): string {
  const filters = [`["amenity"="place_of_worship"]`]
  if (opts.religion) filters.push(`["religion"="${opts.religion}"]`)
  if (opts.denomination) filters.push(`["denomination"="${opts.denomination}"]`)
  return `[out:json][timeout:25];nwr${filters.join("")}(around:${opts.radius},${opts.lat},${opts.lon});out center ${opts.outLimit};`
}

function nearbySection(opts: {
  lat: number
  lon: number
  radius: number
  religion?: string
  denomination?: string
  limit: number
}): Promise<{ lines: string[]; elements: OsmElement[] }> {
  checkRadiusLimit(opts.radius)
  return (async () => {
    const query = buildWorshipQuery({
      lat: opts.lat,
      lon: opts.lon,
      radius: opts.radius,
      religion: opts.religion,
      denomination: opts.denomination,
      outLimit: Math.min(400, Math.max(50, opts.limit * 6)),
    })
    const elements = await overpassPost(query)
    const withDistance: Array<{ el: OsmElement; lat: number; lon: number; distance: number }> = []
    for (const el of elements) {
      const coords = elementCoords(el)
      if (!coords) continue
      withDistance.push({ el, ...coords, distance: haversine(opts.lat, opts.lon, coords.lat, coords.lon) })
    }
    withDistance.sort((a, b) => a.distance - b.distance)
    const shown = withDistance.slice(0, opts.limit)
    const filterText = [opts.religion ? `religion=${opts.religion}` : "", opts.denomination ? `denomination=${opts.denomination}` : ""]
      .filter(Boolean)
      .join(", ")
    const lines = [
      `Places of worship within ${opts.radius} m of ${opts.lat}, ${opts.lon}${filterText ? ` (${filterText})` : ""} — ${withDistance.length} mapped, showing ${shown.length} nearest`,
    ]
    if (shown.length === 0) {
      lines.push("", "No place of worship matched. Try a larger radius, or drop the religion/denomination filter.", ATTRIBUTION)
      return { lines, elements: [] }
    }
    lines.push("")
    shown.forEach((item, i) => lines.push(...placeLines(item.el, i + 1, item.distance)))
    lines.push("", ATTRIBUTION)
    return { lines, elements: shown.map((s) => s.el) }
  })()
}

function checkRadiusLimit(radius: number): void {
  if (radius > 10000) throw new PlacesError("radius_m must be between 50 and 10000")
}

export async function onlineWorshipPlaces(opts: {
  lat: number
  lon: number
  radius_m?: number
  religion?: string
  denomination?: string
  limit?: number
}): Promise<{ lines: string[]; elements: OsmElement[] }> {
  assertCoords(opts.lat, opts.lon)
  const radius = assertRadius(opts.radius_m ?? 1000, 10000)
  const religion = opts.religion ? assertTag(opts.religion, "religion") : undefined
  const denomination = opts.denomination ? assertTag(opts.denomination, "denomination") : undefined
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 20), 1), 50)
  return nearbySection({ lat: opts.lat, lon: opts.lon, radius, religion, denomination, limit })
}

export async function nearbyWorshipPlaces(opts: {
  lat: number
  lon: number
  radius_m?: number
  religion?: string
  denomination?: string
  limit?: number
}): Promise<string> {
  const { lines } = await onlineWorshipPlaces(opts)
  return lines.join("\n")
}

export async function geocodePlace(place: string): Promise<{ text: string; top?: { lat: number; lon: number; displayName: string } }> {
  const query = place.trim()
  if (query.length < 2 || query.length > 120) throw new PlacesError("place must be 2 to 120 characters")
  const hits = await nominatimSearch(query, 5)
  if (hits.length === 0) return { text: `No place found for "${query}". Try a more specific name, e.g. "Brooklyn, New York".` }
  const parsed = hits
    .map((h) => ({ hit: h, lat: Number(h.lat), lon: Number(h.lon) }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
  if (parsed.length === 0) return { text: `No place found for "${query}".` }
  const lines = [`Places matching "${query}" — ${parsed.length} shown`, ""]
  parsed.forEach((p, i) => {
    const label = p.hit.name || p.hit.display_name || query
    lines.push(`${i + 1}. ${label}`)
    if (p.hit.display_name && p.hit.display_name !== label) lines.push(`   ${p.hit.display_name}`)
    const osm = p.hit.osm_type && p.hit.osm_id ? ` · ${OSM_URL}/${p.hit.osm_type}/${p.hit.osm_id}` : ""
    lines.push(`   ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · ${p.hit.type ?? "place"}${osm}`)
  })
  lines.push("", "Data © OpenStreetMap contributors (ODbL), geocoding by Nominatim.")
  const top = parsed[0]
  return { text: lines.join("\n"), top: { lat: top.lat, lon: top.lon, displayName: top.hit.display_name || top.hit.name || query } }
}

export async function searchWorshipPlaces(opts: {
  place: string
  radius_m?: number
  religion?: string
  denomination?: string
  limit?: number
}): Promise<string> {
  assertCoords(0, 0)
  const radius = assertRadius(opts.radius_m ?? 3000, 10000)
  const religion = opts.religion ? assertTag(opts.religion, "religion") : undefined
  const denomination = opts.denomination ? assertTag(opts.denomination, "denomination") : undefined
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 20), 1), 50)
  const query = opts.place.trim()
  if (query.length < 2 || query.length > 120) throw new PlacesError("place must be 2 to 120 characters")
  const hits = await nominatimSearch(query, 1)
  const hit = hits[0]
  const lat = hit ? Number(hit.lat) : NaN
  const lon = hit ? Number(hit.lon) : NaN
  if (!hit || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return `No place found for "${query}". Try a more specific name, e.g. "Brooklyn, New York".`
  }
  const displayName = hit.display_name || hit.name || query
  const { lines } = await nearbySection({ lat, lon, radius, religion, denomination, limit })
  return [`Around ${displayName} (${lat.toFixed(5)}, ${lon.toFixed(5)})`, "", ...lines].join("\n")
}

export async function worshipStats(opts: { lat: number; lon: number; radius_m?: number }): Promise<string> {
  assertCoords(opts.lat, opts.lon)
  const radius = assertRadius(opts.radius_m ?? 2000, 20000)
  const query = buildWorshipQuery({ lat: opts.lat, lon: opts.lon, radius, outLimit: 1500 })
  const elements = await overpassPost(query)
  const religions = new Map<string, number>()
  const denominations = new Map<string, number>()
  for (const el of elements) {
    const tags = el.tags ?? {}
    const religion = tags.religion?.trim() || "(not tagged)"
    const denomination = tags.denomination?.trim() || "(not tagged)"
    religions.set(religion, (religions.get(religion) ?? 0) + 1)
    denominations.set(denomination, (denominations.get(denomination) ?? 0) + 1)
  }
  const sortCounts = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const lines = [
    `Places of worship within ${radius} m of ${opts.lat}, ${opts.lon} — ${elements.length} mapped feature${elements.length === 1 ? "" : "s"}`,
    "",
    "By religion:",
  ]
  const rel = sortCounts(religions)
  if (rel.length === 0) lines.push("  (none found)")
  for (const [name, count] of rel) lines.push(`  ${name}: ${count}`)
  lines.push("", "By denomination (top 12):")
  const den = sortCounts(denominations)
  if (den.length === 0) lines.push("  (none found)")
  for (const [name, count] of den.slice(0, 12)) lines.push(`  ${name}: ${count}`)
  lines.push("", "Counts come from OpenStreetMap tags; many places are untagged.", ATTRIBUTION)
  return lines.join("\n")
}

export async function getWorshipPlace(osmType: string, osmId: number): Promise<string> {
  if (!["node", "way", "relation"].includes(osmType)) throw new PlacesError("osm_type must be node, way or relation")
  if (!Number.isInteger(osmId) || osmId < 1 || osmId > 1_000_000_000_000) throw new PlacesError("osm_id must be a positive whole number")
  const elements = await overpassPost(`[out:json][timeout:25];nwr(id:${osmId});out center;`)
  const el = elements.find((e) => e.type === osmType && e.id === osmId)
  if (!el) throw new PlacesError(`OpenStreetMap has no ${osmType} with id ${osmId}.`)
  const tags = el.tags ?? {}
  const coords = elementCoords(el)
  const lines = [placeTitle(el), ""]
  const info: string[] = [`${el.type}/${el.id}`]
  if (coords) info.push(`${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`)
  info.push(`${OSM_URL}/${el.type}/${el.id}`)
  lines.push(info.join(" · "))
  const keys = Object.keys(tags).sort()
  if (keys.length > 0) {
    lines.push("", "Tags:")
    for (const key of keys) lines.push(`  ${key}: ${tags[key]}`)
  }
  lines.push("", ATTRIBUTION)
  return lines.join("\n")
}

export function listReligionTags(): string {
  return [
    "OpenStreetMap religion= values for amenity=place_of_worship (pass exact lowercase value):",
    "  christian — churches, cathedrals, chapels",
    "  muslim — mosques, masjids, musallas",
    "  jewish — synagogues",
    "  buddhist — temples, monasteries, viharas",
    "  hindu — mandirs, temples",
    "  sikh — gurdwaras",
    "  taoist — temples",
    "  shinto — shrines",
    "  bahai — houses of worship, centres",
    "  jain — temples, derasars",
    "  zoroastrian — fire temples, agiaries",
    "  confucian — temples, halls",
    "  caodaism, druze, mandaean, rastafarian, santeria, candomble, voodoo, tenrikyo, yazidi, wiccan, pagan, spiritist, animist",
    "",
    "Common denomination= values:",
    "  christian: roman_catholic, catholic, protestant, orthodox, anglican, evangelical, baptist, methodist, lutheran, presbyterian, pentecostal, mormon, jehovahs_witness, seventh_day_adventist, quaker",
    "  muslim: sunni, shia, sufi, ibadi, ahmadiyya",
    "  jewish: orthodox, conservative, reform, hasidic",
    "  buddhist: theravada, mahayana, vajrayana, zen, tibetan",
    "  hindu: vaishnavism, shaivism, shaktism",
    "",
    "Values are chosen by OpenStreetMap contributors and vary by area. Pass religion first, then denomination to narrow down.",
  ].join("\n")
}
