/**
 * OpenFlights — open aviation data (airports, airlines, routes).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Data: https://raw.githubusercontent.com/jpatokal/openflights/master/data/{airports,airlines,routes}.dat
 * Fields use "\\N" for null.
 */
const UA = "awesome-servers-mcp/1.0 (openflights-mcp)"
const BASE = "https://raw.githubusercontent.com/jpatokal/openflights/master/data"
const TTL_MS = 10 * 60 * 1000
const MAX_TEXT = 18000

export class OpenFlightsError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/plain,*/*" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new OpenFlightsError(`OpenFlights request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new OpenFlightsError(`OpenFlights responded HTTP ${res.status}`)
  return res.text()
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"'
          i++
        } else inQuotes = false
      } else cur += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ",") {
      out.push(cur)
      cur = ""
    } else cur += ch
  }
  out.push(cur)
  return out
}

function val(s: string | undefined): string {
  const t = (s ?? "").trim()
  return t === "\\N" ? "" : t
}

function num(s: string | undefined): number | null {
  const t = val(s)
  if (t === "") return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface Airport {
  id: number
  name: string
  city: string
  country: string
  iata: string
  icao: string
  lat: number | null
  lon: number | null
  alt: number | null
  timezone: number | null
  tz: string
  type: string
}

export interface Airline {
  id: number
  name: string
  alias: string
  iata: string
  icao: string
  callsign: string
  country: string
  active: string
}

export interface Route {
  airline: string
  airlineId: string
  src: string
  srcId: string
  dst: string
  dstId: string
  codeshare: string
  stops: string
  equipment: string
}

export function parseAirports(text: string): Airport[] {
  const out: Airport[] = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const c = parseCsvLine(line)
    if (c.length < 8) continue
    const id = Number(val(c[0]))
    const name = val(c[1])
    if (!Number.isFinite(id) || !name) continue
    out.push({
      id,
      name,
      city: val(c[2]),
      country: val(c[3]),
      iata: val(c[4]),
      icao: val(c[5]),
      lat: num(c[6]),
      lon: num(c[7]),
      alt: num(c[8]),
      timezone: num(c[9]),
      tz: val(c[11]),
      type: val(c[12]),
    })
  }
  if (out.length === 0) throw new OpenFlightsError("OpenFlights airports file has no rows")
  return out
}

export function parseAirlines(text: string): Airline[] {
  const out: Airline[] = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const c = parseCsvLine(line)
    if (c.length < 7) continue
    const id = Number(val(c[0]))
    const name = val(c[1])
    if (!Number.isFinite(id) || !name) continue
    out.push({
      id,
      name,
      alias: val(c[2]),
      iata: val(c[3]),
      icao: val(c[4]),
      callsign: val(c[5]),
      country: val(c[6]),
      active: val(c[7]),
    })
  }
  if (out.length === 0) throw new OpenFlightsError("OpenFlights airlines file has no rows")
  return out
}

export function parseRoutes(text: string): Route[] {
  const out: Route[] = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const c = parseCsvLine(line)
    if (c.length < 8) continue
    const airline = val(c[0])
    const src = val(c[2])
    const dst = val(c[4])
    if (!airline || !src || !dst) continue
    out.push({
      airline,
      airlineId: val(c[1]),
      src,
      srcId: val(c[3]),
      dst,
      dstId: val(c[5]),
      codeshare: val(c[6]),
      stops: val(c[7]),
      equipment: val(c[8]),
    })
  }
  if (out.length === 0) throw new OpenFlightsError("OpenFlights routes file has no rows")
  return out
}

let airportsCache: { at: number; rows: Airport[] } | null = null
let airlinesCache: { at: number; rows: Airline[] } | null = null
let routesCache: { at: number; rows: Route[] } | null = null

export function resetCache(): void {
  airportsCache = null
  airlinesCache = null
  routesCache = null
}

async function loadAirports(): Promise<Airport[]> {
  if (airportsCache && Date.now() - airportsCache.at < TTL_MS) return airportsCache.rows
  const rows = parseAirports(await fetchText(`${BASE}/airports.dat`))
  airportsCache = { at: Date.now(), rows }
  return rows
}

async function loadAirlines(): Promise<Airline[]> {
  if (airlinesCache && Date.now() - airlinesCache.at < TTL_MS) return airlinesCache.rows
  const rows = parseAirlines(await fetchText(`${BASE}/airlines.dat`))
  airlinesCache = { at: Date.now(), rows }
  return rows
}

async function loadRoutes(): Promise<Route[]> {
  if (routesCache && Date.now() - routesCache.at < TTL_MS) return routesCache.rows
  const rows = parseRoutes(await fetchText(`${BASE}/routes.dat`))
  routesCache = { at: Date.now(), rows }
  return rows
}

function airportCode(a: Airport): string {
  return a.iata || a.icao || `#${a.id}`
}

export async function searchAirports(query: string, limit = 20): Promise<string> {
  const q = query.trim().toLowerCase()
  if (q.length < 1 || q.length > 80) throw new OpenFlightsError("query must be 1 to 80 characters")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new OpenFlightsError("limit must be an integer from 1 to 50")
  const airports = await loadAirports()
  const hits = airports.filter(
    (a) =>
      a.name.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q) ||
      a.country.toLowerCase().includes(q) ||
      (a.iata && a.iata.toLowerCase() === q) ||
      (a.icao && a.icao.toLowerCase() === q)
  )
  if (hits.length === 0) throw new OpenFlightsError(`No OpenFlights airport matches "${query}"`)
  hits.sort((a, b) => {
    const ae = a.iata.toLowerCase() === q || a.icao.toLowerCase() === q ? 0 : 1
    const be = b.iata.toLowerCase() === q || b.icao.toLowerCase() === q ? 0 : 1
    return ae - be || a.name.localeCompare(b.name)
  })
  const shown = hits.slice(0, limit)
  const lines = shown.map((a) => {
    const where = [a.city, a.country].filter(Boolean).join(", ")
    const coords = a.lat !== null && a.lon !== null ? ` — ${a.lat}, ${a.lon}` : ""
    return `- ${airportCode(a)}: ${a.name}${where ? ` — ${where}` : ""}${coords}`
  })
  return limitText(`OpenFlights — airports matching "${query}" (showing ${shown.length} of ${hits.length})\n${lines.join("\n")}`)
}

function checkCode(code: string): string {
  const q = code.trim().toUpperCase()
  if (!/^[A-Z0-9]{3,4}$/.test(q)) throw new OpenFlightsError("code must be a 3-letter IATA or 4-letter ICAO airport code such as LHR or EGLL")
  return q
}

export async function airportDetails(code: string): Promise<string> {
  const q = checkCode(code)
  const a = (await loadAirports()).find((x) => x.iata.toUpperCase() === q || x.icao.toUpperCase() === q)
  if (!a) throw new OpenFlightsError(`No OpenFlights airport with IATA/ICAO code "${q}"`)
  const lines = [
    `OpenFlights — ${a.name}${a.iata || a.icao ? ` (${[a.iata, a.icao].filter(Boolean).join(" / ")})` : ""}`,
    `Airport ID: ${a.id}`,
    a.city ? `City: ${a.city}` : "",
    a.country ? `Country: ${a.country}` : "",
    a.lat !== null && a.lon !== null ? `Coordinates: ${a.lat}, ${a.lon}` : "",
    a.alt !== null ? `Altitude: ${a.alt} ft` : "",
    a.timezone !== null || a.tz ? `Timezone: ${a.timezone !== null ? `UTC${a.timezone >= 0 ? "+" : ""}${a.timezone}` : "offset n/a"}${a.tz ? ` (${a.tz})` : ""}` : "",
    a.type ? `Type: ${a.type}` : "",
  ].filter(Boolean)
  return lines.join("\n")
}

export async function searchAirlines(query: string, limit = 20): Promise<string> {
  const q = query.trim().toLowerCase()
  if (q.length < 1 || q.length > 80) throw new OpenFlightsError("query must be 1 to 80 characters")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new OpenFlightsError("limit must be an integer from 1 to 50")
  const airlines = await loadAirlines()
  const hits = airlines.filter(
    (a) =>
      a.name.toLowerCase().includes(q) ||
      a.alias.toLowerCase().includes(q) ||
      a.callsign.toLowerCase().includes(q) ||
      (a.iata && a.iata.toLowerCase() === q) ||
      (a.icao && a.icao.toLowerCase() === q)
  )
  if (hits.length === 0) throw new OpenFlightsError(`No OpenFlights airline matches "${query}"`)
  hits.sort((a, b) => a.name.localeCompare(b.name))
  const shown = hits.slice(0, limit)
  const lines = shown.map((a) => {
    const code = a.iata || a.icao || `#${a.id}`
    const extra = [a.iata && a.icao ? `ICAO ${a.icao}` : "", a.callsign ? `callsign ${a.callsign}` : ""].filter(Boolean).join(", ")
    const status = a.active === "Y" ? "active" : a.active === "N" ? "inactive" : "status n/a"
    return `- ${code}: ${a.name}${extra ? ` (${extra})` : ""}${a.country ? ` — ${a.country}` : ""} — ${status}`
  })
  return limitText(`OpenFlights — airlines matching "${query}" (showing ${shown.length} of ${hits.length})\n${lines.join("\n")}`)
}

export async function airportRoutes(code: string, limit = 50): Promise<string> {
  const q = checkCode(code)
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new OpenFlightsError("limit must be an integer from 1 to 200")
  const routes = await loadRoutes()
  const hits = routes.filter((r) => r.src.toUpperCase() === q || r.dst.toUpperCase() === q)
  if (hits.length === 0) throw new OpenFlightsError(`No OpenFlights routes found for airport "${q}"`)
  const shown = hits.slice(0, limit)
  const lines = shown.map((r) => {
    const bits = [
      `- ${r.airline}: ${r.src.toUpperCase()} → ${r.dst.toUpperCase()}`,
      r.stops && r.stops !== "0" ? `(${r.stops} stops)` : "",
      r.equipment ? `— ${r.equipment}` : "",
      r.codeshare === "Y" ? "(codeshare)" : "",
    ].filter(Boolean)
    return bits.join(" ")
  })
  return limitText(`OpenFlights — routes for ${q} (showing ${shown.length} of ${hits.length})\n${lines.join("\n")}`)
}
