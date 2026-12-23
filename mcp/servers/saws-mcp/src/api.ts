/**
 * SAWS — South African Weather Service, WIS 2.0 Global Discovery Catalogue (OGC API Features).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Base: https://wis.weathersa.co.za/oapi
 *  - Stations:     /collections/stations/items
 *  - Observations: /collections/urn:wmo:md:za-weathersa:xoeh2t/items?sortby=-reportTime
 */
const UA = "awesome-servers-mcp/1.0 (saws-mcp)"
const BASE = "https://wis.weathersa.co.za/oapi"
const OBS_COLLECTION = "urn:wmo:md:za-weathersa:xoeh2t"
const MAX_TEXT = 18000

export class SawsError extends Error {}

interface Feature {
  id?: unknown
  geometry?: { coordinates?: number[] }
  properties?: Record<string, unknown>
}

async function getJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new SawsError(`SAWS request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  let data: unknown = null
  try {
    data = JSON.parse(body)
  } catch {
    data = null
  }
  if (!res.ok) throw new SawsError(`SAWS responded HTTP ${res.status}`)
  if (data === null) throw new SawsError("SAWS returned invalid JSON")
  return data
}

function features(data: unknown): { list: Feature[]; matched: number | null } {
  if (!data || typeof data !== "object" || !Array.isArray((data as { features?: unknown }).features)) {
    throw new SawsError("SAWS returned an unexpected response")
  }
  const d = data as { features: Feature[]; numberMatched?: unknown }
  return { list: d.features, matched: typeof d.numberMatched === "number" ? d.numberMatched : null }
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface Station {
  id: string
  name: string
  traditionalId: string
  facilityType: string
  territory: string
  status: string
  lat: number | null
  lon: number | null
  ele: number | null
}

export function parseStations(data: unknown): { stations: Station[]; matched: number | null } {
  const { list, matched } = features(data)
  const stations: Station[] = []
  for (const f of list) {
    const p = f.properties ?? {}
    const id = str(p.wigos_station_identifier) || str(p.id)
    const name = str(p.name)
    if (!id && !name) continue
    const coords = f.geometry?.coordinates
    stations.push({
      id,
      name,
      traditionalId: str(p.traditional_station_identifier),
      facilityType: str(p.facility_type),
      territory: str(p.territory_name),
      status: str(p.status),
      lon: num(coords?.[0]),
      lat: num(coords?.[1]),
      ele: num(coords?.[2]),
    })
  }
  return { stations, matched }
}

export interface Observation {
  id: string
  phenomenon: string
  value: string
  units: string
  reportTime: string
  wigos: string
}

export function parseObservations(data: unknown): { observations: Observation[]; matched: number | null } {
  const { list, matched } = features(data)
  const observations: Observation[] = []
  for (const f of list) {
    const p = f.properties ?? {}
    const phenomenon = str(p.name)
    const reportTime = str(p.reportTime)
    if (!phenomenon && !reportTime) continue
    observations.push({
      id: str(f.id) || str(p.id),
      phenomenon,
      value: str(p.value),
      units: str(p.units),
      reportTime,
      wigos: str(p.wigos_station_identifier),
    })
  }
  return { observations, matched }
}

export async function listStations(query?: string, limit = 50): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new SawsError("limit must be an integer from 1 to 200")
  const { stations, matched } = parseStations(await getJson(`${BASE}/collections/stations/items?limit=1000`))
  if (stations.length === 0) throw new SawsError("SAWS returned no stations")
  stations.sort((a, b) => a.name.localeCompare(b.name))
  const q = (query ?? "").trim().toLowerCase()
  const hits = q
    ? stations.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.traditionalId.toLowerCase().includes(q) ||
          s.territory.toLowerCase().includes(q)
      )
    : stations
  if (hits.length === 0) throw new SawsError(`No SAWS station matches "${query}"`)
  const shown = hits.slice(0, limit)
  const lines = shown.map((s) => {
    const ids = [s.id ? `WIGOS ${s.id}` : "", s.traditionalId ? `WMO ${s.traditionalId}` : ""].filter(Boolean).join(" / ")
    const where = s.lat !== null && s.lon !== null ? ` (${s.lat}, ${s.lon}${s.ele !== null ? `, ${s.ele} m` : ""})` : ""
    const meta = [s.facilityType, s.territory, s.status].filter(Boolean).join(", ")
    return `- ${s.name || "unnamed"}${ids ? ` — ${ids}` : ""}${where}${meta ? ` — ${meta}` : ""}`
  })
  const head = `SAWS South Africa — stations${q ? ` matching "${query}"` : ""} (showing ${shown.length} of ${hits.length}${matched !== null ? `, ${matched} total` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function latestObservations(station?: string, limit = 50): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new SawsError("limit must be an integer from 1 to 200")
  const q = (station ?? "").trim().toLowerCase()
  const fetchLimit = q ? 1000 : limit
  const { observations } = parseObservations(
    await getJson(`${BASE}/collections/${OBS_COLLECTION}/items?sortby=-reportTime&limit=${fetchLimit}`)
  )
  if (observations.length === 0) throw new SawsError("SAWS returned no observations")
  const filtered = q ? observations.filter((o) => o.wigos.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)) : observations
  if (filtered.length === 0) {
    throw new SawsError(`No SAWS observation matches station "${station}" in the latest ${observations.length} records`)
  }
  const shown = filtered.slice(0, limit)
  const lines = shown.map((o) => {
    const value = o.value ? `${o.value}${o.units ? ` ${o.units}` : ""}` : "no value"
    return `- ${o.reportTime || "?"} ${o.wigos || "unknown station"} ${o.phenomenon || "unknown"}: ${value}`
  })
  const head = `SAWS South Africa — latest WIS 2.0 SYNOP observations (showing ${shown.length} of ${observations.length} newest records${q ? `, station filter "${station}"` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}
