/**
 * Sea level — Permanent Service for Mean Sea Level (PSMSL), keyless.
 *
 * Sources:
 *   Station list:  https://psmsl.org/data/obtaining/            (1,600+ stations)
 *   Station page:  https://psmsl.org/data/obtaining/stations/:id.php
 *   Monthly data:  https://psmsl.org/data/obtaining/rlr.monthly.data/:id.rlrdata
 *   Annual data:   https://psmsl.org/data/obtaining/rlr.annual.data/:id.rlrdata
 *
 * Values are in millimetres on the Revised Local Reference (RLR) datum.
 * Data line formats:
 *   monthly: 1856.0417;  6721; 0;000   (year.fraction; value mm; flag; code)
 *   annual:  1856;       6698;N;000    (year; value mm; flag; code)
 */
const PSMSL = "https://psmsl.org"
const UA = "awesome-servers-mcp/1.0 (sea-level-mcp)"
const MAX_TEXT = 18000

export class SeaLevelError extends Error {}

export interface Station {
  id: number
  name: string
  lat: number
  lon: number
  country: string
  countryCode: string
  updated?: string
}

interface Reading {
  year: number
  frac: number
  value: number
  flag: string
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getText(url: string): Promise<string> {
  const hit = cache.get(url)
  if (typeof hit === "string") return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "text/html, text/plain;q=0.9", "user-agent": UA } })
    if (!res.ok) throw new SeaLevelError(`PSMSL responded HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) throw new SeaLevelError("PSMSL returned an empty response")
    cache.set(url, text)
    return text
  } catch (e) {
    if (e instanceof SeaLevelError) throw e
    if ((e as Error).name === "AbortError") throw new SeaLevelError("PSMSL request timed out")
    throw new SeaLevelError(`PSMSL request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim()
}

async function loadStations(): Promise<Station[]> {
  const hit = cache.get("stations")
  if (Array.isArray(hit)) return hit as Station[]
  const html = await getText(`${PSMSL}/data/obtaining/`)
  const stations: Station[] = []
  for (const chunk of html.split(/<tr[\s>]/i).slice(1)) {
    const row = chunk.split(/<\/tr>/i)[0] ?? ""
    const idMatch = /href=["']\.\/stations\/(\d+)\.php["']/i.exec(row)
    if (!idMatch) continue
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripTags(m[1]))
    if (cells.length < 4) continue
    const id = Number(idMatch[1])
    const name = cells[0]
    const lat = Number(cells[2])
    const lon = Number(cells[3])
    if (!Number.isInteger(id) || !name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue
    const abbr = /<abbr[^>]*title=["']([^"']+)["'][^>]*>([\s\S]*?)<\/abbr>/i.exec(row)
    const country = abbr ? decodeEntities(abbr[1]).replace(/\s+/g, " ").trim() : cells[5] ?? ""
    const countryCode = abbr ? stripTags(abbr[2]) : cells[5] ?? ""
    const updated = cells[6] && /^\d{2}\/\d{2}\/\d{4}$/.test(cells[6]) ? cells[6] : undefined
    stations.push({ id, name, lat, lon, country, countryCode, updated })
  }
  if (!stations.length) throw new SeaLevelError("PSMSL returned no stations")
  cache.set("stations", stations)
  return stations
}

function parseReadings(text: string): Reading[] {
  const readings: Reading[] = []
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const parts = trimmed.split(";")
    if (parts.length < 2) continue
    const time = Number(parts[0].trim())
    const value = Number(parts[1].trim())
    if (!Number.isFinite(time) || !Number.isFinite(value)) continue
    const year = Math.floor(time)
    const frac = time - year
    readings.push({ year, frac, value, flag: (parts[2] ?? "").trim() })
  }
  return readings
}

async function getReadings(id: number, kind: "monthly" | "annual"): Promise<Reading[]> {
  const path = kind === "monthly" ? "rlr.monthly.data" : "rlr.annual.data"
  const url = `${PSMSL}/data/obtaining/${path}/${id}.rlrdata`
  const hit = cache.get(url)
  if (Array.isArray(hit)) return hit as Reading[]
  const text = await getText(url)
  const readings = parseReadings(text)
  if (!readings.length) throw new SeaLevelError(`PSMSL returned no ${kind} data for station ${id}`)
  cache.set(url, readings)
  return readings
}

function validateId(id: number): number {
  if (!Number.isInteger(id) || id < 1 || id > 100000) throw new SeaLevelError("station id must be a positive integer")
  return id
}

function validateLatLon(lat: number, lon: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new SeaLevelError("lat must be between -90 and 90")
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new SeaLevelError("lon must be between -180 and 180")
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; narrow the range or lower the limit]`
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)))
}

function monthOf(frac: number): number {
  const month = Math.round(frac * 12 + 0.5)
  return Math.min(12, Math.max(1, month))
}

const pad2 = (n: number): string => String(n).padStart(2, "0")
const meters = (mm: number): string => (mm / 1000).toFixed(3)

export async function listStations(opts: { query?: string; country?: string; limit?: number }): Promise<string> {
  const limit = opts.limit ?? 30
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new SeaLevelError("limit must be an integer between 1 and 100")
  const query = (opts.query ?? "").trim().toLowerCase()
  const country = (opts.country ?? "").trim().toLowerCase()
  if (query.length > 100) throw new SeaLevelError("query must be 100 characters or fewer")
  if (country.length > 100) throw new SeaLevelError("country must be 100 characters or fewer")
  const stations = await loadStations()
  const matched = stations.filter((s) => {
    if (query && !s.name.toLowerCase().includes(query)) return false
    if (country && !`${s.country} ${s.countryCode}`.toLowerCase().includes(country)) return false
    return true
  })
  const what = [query ? `name "${query}"` : "", country ? `country "${country}"` : ""].filter(Boolean).join(" and ")
  if (!matched.length) {
    return `No PSMSL stations match ${what || "the filters"} (${stations.length} stations in total).`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `PSMSL tide gauges — ${matched.length} station${matched.length === 1 ? "" : "s"}${what ? ` matching ${what}` : ""}${matched.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const s of shown) {
    lines.push(`${s.id} — ${s.name} — ${s.country}${s.countryCode ? ` (${s.countryCode})` : ""} — ${s.lat}, ${s.lon}${s.updated ? ` — updated ${s.updated}` : ""}`)
  }
  lines.push("", "Use get_station, get_tide_gauge_data or nearby_stations with a station id.")
  return cap(lines.join("\n"))
}

export async function getStation(opts: { id: number }): Promise<string> {
  const id = validateId(opts.id)
  const stations = await loadStations()
  const station = stations.find((s) => s.id === id)
  if (!station) throw new SeaLevelError(`station ${id} not found in the PSMSL station list`)
  const annual = await getReadings(id, "annual")
  const monthly = await getReadings(id, "monthly")
  const firstAnnual = annual[0]
  const lastAnnual = annual[annual.length - 1]
  const recent = annual.slice(-10)
  const mean = recent.reduce((sum, r) => sum + r.value, 0) / recent.length
  const firstMonth = monthly[0]
  const lastMonth = monthly[monthly.length - 1]
  const change = lastAnnual.value - firstAnnual.value
  const lines = [
    `# ${station.name} (station ${id})`,
    `Country: ${station.country}${station.countryCode ? ` (${station.countryCode})` : ""}`,
    `Location: ${station.lat}, ${station.lon}`,
    station.updated ? `Last updated: ${station.updated}` : "",
    `Monthly records: ${firstMonth.year}-${pad2(monthOf(firstMonth.frac))} to ${lastMonth.year}-${pad2(monthOf(lastMonth.frac))} (${monthly.length} values)`,
    `Annual records: ${firstAnnual.year} to ${lastAnnual.year} (${annual.length} years)`,
    "",
    `Latest annual RLR: ${lastAnnual.value} mm (${meters(lastAnnual.value)} m) in ${lastAnnual.year}`,
    `Mean of last ${recent.length} annual values: ${(mean / 1000).toFixed(2)} m`,
    `Change from first annual value (${firstAnnual.year}, ${meters(firstAnnual.value)} m): ${change >= 0 ? "+" : ""}${change} mm`,
    "",
    `Station page: ${PSMSL}/data/obtaining/stations/${id}.php`,
    `Annual data: ${PSMSL}/data/obtaining/rlr.annual.data/${id}.rlrdata`,
  ].filter((line, i, arr) => line !== "" || (i > 0 && arr[i - 1] !== ""))
  return cap(lines.join("\n"))
}

export async function getTideGaugeData(opts: {
  id: number
  kind?: "monthly" | "annual"
  start_year?: number
  end_year?: number
  limit?: number
}): Promise<string> {
  const id = validateId(opts.id)
  const kind = opts.kind ?? "annual"
  if (kind !== "monthly" && kind !== "annual") throw new SeaLevelError('kind must be "monthly" or "annual"')
  const limit = opts.limit ?? 60
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new SeaLevelError("limit must be an integer between 1 and 500")
  const start = opts.start_year
  const end = opts.end_year
  for (const [label, val] of [["start_year", start], ["end_year", end]] as const) {
    if (val !== undefined && (!Number.isInteger(val) || val < 1700 || val > 2200)) {
      throw new SeaLevelError(`${label} must be an integer between 1700 and 2200`)
    }
  }
  if (start !== undefined && end !== undefined && start > end) throw new SeaLevelError("start_year must not be after end_year")
  const stations = await loadStations()
  const station = stations.find((s) => s.id === id)
  if (!station) throw new SeaLevelError(`station ${id} not found in the PSMSL station list`)
  const all = await getReadings(id, kind)
  const matched = all.filter((r) => (start === undefined || r.year >= start) && (end === undefined || r.year <= end))
  if (!matched.length) {
    return `No ${kind} RLR records for station ${id} (${station.name}) in that year range.`
  }
  const picked = matched.slice(-limit).reverse()
  const range = start !== undefined || end !== undefined ? ` ${start ?? "…"}–${end ?? "…"}` : ""
  const lines = [
    `${station.name} (station ${id}) — ${kind} RLR data${range} — showing ${picked.length} of ${matched.length} records, newest first (mm on RLR datum)`,
    "",
  ]
  for (const r of picked) {
    const flag = r.flag && r.flag !== "0" && r.flag !== "N" ? ` [flag ${r.flag}]` : ""
    const label = kind === "monthly" ? `${r.year}-${pad2(monthOf(r.frac))}` : String(r.year)
    lines.push(`${label}: ${r.value} mm${flag}`)
  }
  lines.push("", `Source: ${PSMSL}/data/obtaining/${kind === "monthly" ? "rlr.monthly.data" : "rlr.annual.data"}/${id}.rlrdata`)
  return cap(lines.join("\n"))
}

export async function nearbyStations(opts: { lat: number; lon: number; limit?: number }): Promise<string> {
  validateLatLon(opts.lat, opts.lon)
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new SeaLevelError("limit must be an integer between 1 and 50")
  const stations = await loadStations()
  const ranked = stations
    .map((s) => ({ s, km: distanceKm(opts.lat, opts.lon, s.lat, s.lon) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
  const lines = [`PSMSL stations nearest to ${opts.lat}, ${opts.lon}`, ""]
  for (const { s, km } of ranked) {
    lines.push(`${s.id} — ${s.name} — ${s.country} — ${km < 10 ? km.toFixed(1) : Math.round(km)} km away — ${s.lat}, ${s.lon}`)
  }
  lines.push("", "Use get_station or get_tide_gauge_data with a station id.")
  return cap(lines.join("\n"))
}
