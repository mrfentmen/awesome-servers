/**
 * DMI — Danish Meteorological Institute open observations (metObs API v2).
 * Keyless: no signup, no API key, no environment variables.
 *
 * API: https://opendataapi.dmi.dk/v2/metObs
 *  - collections: observation, station (OGC API Features)
 */
const UA = "awesome-servers-mcp/1.0 (dmi-mcp)"
const BASE = "https://opendataapi.dmi.dk/v2/metObs"
const MAX_TEXT = 18000

export class DmiError extends Error {}

interface Feature {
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
    throw new DmiError(`DMI request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  let data: unknown = null
  try {
    data = JSON.parse(body)
  } catch {
    data = null
  }
  if (!res.ok) {
    const msg =
      data && typeof data === "object" && "message" in data ? String((data as { message: unknown }).message) : body.slice(0, 200)
    throw new DmiError(`DMI responded HTTP ${res.status}${msg ? `: ${msg}` : ""}`)
  }
  if (data === null) throw new DmiError("DMI returned invalid JSON")
  return data
}

function features(data: unknown): Feature[] {
  if (!data || typeof data !== "object" || !Array.isArray((data as { features?: unknown }).features)) {
    throw new DmiError("DMI returned an unexpected response")
  }
  return (data as { features: Feature[] }).features
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function isoNoMs(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, "Z")
}

function checkDateTime(label: string, value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?Z?)?$/.test(value)) {
    throw new DmiError(`${label} must be an ISO date or datetime such as 2026-12-22 or 2026-12-22T06:00:00Z`)
  }
  return value
}

function checkParameter(parameter: string): string {
  const p = parameter.trim()
  if (!/^[A-Za-z0-9_]{2,60}$/.test(p)) throw new DmiError("parameter must be a DMI parameter ID such as temp_dry")
  return p
}

export interface Station {
  stationId: string
  name: string
  owner: string
  type: string
  country: string
  parameters: string[]
  lon: number | null
  lat: number | null
}

export function parseStations(data: unknown): Station[] {
  const out: Station[] = []
  for (const f of features(data)) {
    const p = f.properties ?? {}
    const id = str(p.stationId)
    if (!id) continue
    const coords = f.geometry?.coordinates
    out.push({
      stationId: id,
      name: str(p.name),
      owner: str(p.owner),
      type: str(p.type),
      country: str(p.country),
      parameters: Array.isArray(p.parameterId) ? p.parameterId.map(str).filter(Boolean) : [],
      lon: typeof coords?.[0] === "number" ? coords[0] : null,
      lat: typeof coords?.[1] === "number" ? coords[1] : null,
    })
  }
  if (out.length === 0) throw new DmiError("DMI returned no stations")
  return out
}

export interface Observation {
  stationId: string
  parameterId: string
  value: number
  observed: string
  lon: number | null
  lat: number | null
}

export function parseObservations(data: unknown): Observation[] {
  const out: Observation[] = []
  for (const f of features(data)) {
    const p = f.properties ?? {}
    if (typeof p.value !== "number" || !Number.isFinite(p.value)) continue
    const coords = f.geometry?.coordinates
    out.push({
      stationId: str(p.stationId),
      parameterId: str(p.parameterId),
      value: p.value,
      observed: str(p.observed),
      lon: typeof coords?.[0] === "number" ? coords[0] : null,
      lat: typeof coords?.[1] === "number" ? coords[1] : null,
    })
  }
  return out
}

export async function listParameters(): Promise<string> {
  const stations = parseStations(await getJson(`${BASE}/collections/station/items?limit=1000`))
  const counts = new Map<string, number>()
  for (const s of stations) {
    for (const p of s.parameters) counts.set(p, (counts.get(p) ?? 0) + 1)
  }
  const lines = [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([p, n]) => `- ${p}: ${n} station${n === 1 ? "" : "s"}`)
  if (lines.length === 0) throw new DmiError("DMI station metadata lists no parameters")
  return limitText(`DMI — observation parameters (${lines.length})\n${lines.join("\n")}`)
}

export async function listStations(query?: string, limit = 30): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new DmiError("limit must be an integer from 1 to 200")
  const stations = parseStations(await getJson(`${BASE}/collections/station/items?limit=1000`))
  stations.sort((a, b) => a.stationId.localeCompare(b.stationId))
  const q = (query ?? "").trim().toLowerCase()
  const list = q ? stations.filter((s) => s.name.toLowerCase().includes(q) || s.stationId.toLowerCase().includes(q)) : stations
  if (list.length === 0) throw new DmiError(`No DMI station matches "${query}"`)
  const shown = list.slice(0, limit)
  const lines = shown.map((s) => {
    const where = s.lat !== null && s.lon !== null ? ` (${s.lat.toFixed(3)}, ${s.lon.toFixed(3)})` : ""
    const params = s.parameters.length ? ` — params: ${s.parameters.join(", ")}` : ""
    return `- ${s.stationId}: ${s.name || "unnamed"}${s.type ? ` [${s.type}]` : ""}${where}${params}`
  })
  const head = `DMI — stations${q ? ` matching "${query}"` : ""} (showing ${shown.length} of ${list.length})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function latestObservations(parameter: string, stationId?: string, hours = 6, limit = 20): Promise<string> {
  const p = checkParameter(parameter)
  const sid = (stationId ?? "").trim()
  if (sid && !/^[A-Za-z0-9_-]{3,20}$/.test(sid)) throw new DmiError("station_id must look like a DMI station ID such as 06181")
  if (!Number.isInteger(hours) || hours < 1 || hours > 168) throw new DmiError("hours must be an integer from 1 to 168")
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new DmiError("limit must be an integer from 1 to 200")
  const end = new Date()
  const start = new Date(end.getTime() - hours * 3600 * 1000)
  const params = new URLSearchParams({
    parameterId: p,
    datetime: `${isoNoMs(start)}/${isoNoMs(end)}`,
    limit: "1000",
  })
  if (sid) params.set("stationId", sid)
  const rows = parseObservations(await getJson(`${BASE}/collections/observation/items?${params.toString()}`))
  if (rows.length === 0) {
    throw new DmiError(`No DMI observations for parameter "${p}" in the last ${hours}h. Use list_parameters to see valid IDs.`)
  }
  rows.sort((a, b) => b.observed.localeCompare(a.observed))
  const latestByStation = new Map<string, Observation>()
  for (const r of rows) {
    if (!latestByStation.has(r.stationId)) latestByStation.set(r.stationId, r)
  }
  const picked = [...latestByStation.values()].slice(0, limit)
  const lines = picked.map((r) => `- ${r.stationId || "unknown station"}: ${r.value} (observed ${r.observed || "?"})`)
  const head = `DMI — latest ${p} observations (last ${hours}h, ${picked.length} stations${rows.length > picked.length ? `, newest of ${rows.length} records` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function observationHistory(parameter: string, stationId: string, start: string, end?: string): Promise<string> {
  const p = checkParameter(parameter)
  const sid = stationId.trim()
  if (!/^[A-Za-z0-9_-]{3,20}$/.test(sid)) throw new DmiError("station_id must look like a DMI station ID such as 06181")
  const from = checkDateTime("start", start.trim())
  const to = end ? checkDateTime("end", end.trim()) : isoNoMs(new Date())
  const params = new URLSearchParams({
    parameterId: p,
    stationId: sid,
    datetime: `${from}/${to}`,
    limit: "1000",
  })
  const rows = parseObservations(await getJson(`${BASE}/collections/observation/items?${params.toString()}`))
  if (rows.length === 0) throw new DmiError(`No DMI observations found for ${p} at station ${sid} between ${from} and ${to}`)
  rows.sort((a, b) => a.observed.localeCompare(b.observed))
  const shown = rows.length > 200 ? rows.slice(-200) : rows
  const lines = shown.map((r) => `- ${r.observed || "?"}: ${r.value}`)
  const head = `DMI — ${p} at station ${sid} (${from} to ${to}, ${rows.length} records${rows.length > shown.length ? ", latest 200 shown" : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}
