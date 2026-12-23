/**
 * PurpleAir API v1 — air quality sensors (PM2.5, humidity, temperature).
 * https://api.purpleair.com/
 *
 * Needs a PurpleAir API read key in PURPLEAIR_API_KEY (header X-API-Key).
 * Response shapes (from the PurpleAir OpenAPI spec):
 *  - GET /v1/sensors            { fields: [...], data: [[...]], ... }  (sensor_index is always first)
 *  - GET /v1/sensors/{index}    { time_stamp, data_time_stamp, sensor: { ... } }
 *  - GET /v1/sensors/{index}/history { sensor_index, start_timestamp, end_timestamp, average, fields: [...], data: [[...]] }
 *  - errors                     { error, description }
 */
const UA = "awesome-servers-mcp/1.0 (purpleair-mcp)"
const BASE = "https://api.purpleair.com/v1"
const MAX_TEXT = 18000
const DEFAULT_FIELDS = "name,latitude,longitude,pm2.5_atm,humidity,temperature,last_seen,location_type"
const MAX_FIELDS = 20
const AVERAGE_MAX_DAYS: Record<number, number> = { 0: 30, 10: 60, 30: 90, 60: 180, 360: 365, 1440: 730 }
const TIME_FIELDS = new Set(["last_seen", "last_modified", "date_created"])

export class PurpleAirError extends Error {}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function text(v: unknown): string | undefined {
  if (typeof v === "string") {
    const s = v.trim()
    return s === "" ? undefined : s
  }
  return undefined
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export function getKey(): string {
  const k = process.env.PURPLEAIR_API_KEY?.trim()
  if (!k) throw new PurpleAirError("PURPLEAIR_API_KEY is not set. Create a free PurpleAir API read key at https://develop.purpleair.com/")
  return k
}

function parseFields(input: string | undefined, fallback: string): string[] {
  const raw = (input ?? fallback)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  if (raw.length === 0) throw new PurpleAirError("fields must list at least one PurpleAir sensor field")
  if (raw.length > MAX_FIELDS) throw new PurpleAirError(`fields accepts at most ${MAX_FIELDS} fields per request`)
  const seen = new Set<string>()
  for (const f of raw) {
    if (!/^[A-Za-z0-9_.]{1,30}$/.test(f)) {
      throw new PurpleAirError(`Invalid PurpleAir field name "${f}" (letters, digits, underscores and dots only)`)
    }
    if (f === "sensor_index") throw new PurpleAirError("Do not include sensor_index in fields — PurpleAir always returns it as a column")
    seen.add(f)
  }
  return [...seen]
}

function cell(v: unknown): string {
  if (v === null || v === undefined) return "n/a"
  if (typeof v === "string") return v
  if (typeof v === "number" || typeof v === "boolean") return String(v)
  return JSON.stringify(v)
}

function fmt(key: string, v: unknown): string {
  if (v === null || v === undefined) return "n/a"
  if (typeof v === "number" && TIME_FIELDS.has(key) && v > 0) {
    return `${v} (${new Date(v * 1000).toISOString()})`
  }
  return cell(v)
}

async function request(path: string, params: URLSearchParams): Promise<unknown> {
  const key = getKey()
  const qs = params.toString()
  const url = `${BASE}${path}${qs ? `?${qs}` : ""}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json", "X-API-Key": key },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new PurpleAirError(`PurpleAir request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  let parsed: unknown = null
  try {
    parsed = body.trim() ? JSON.parse(body) : null
  } catch {
    parsed = null
  }
  if (!res.ok) {
    if (isRecord(parsed)) {
      const err = text(parsed.error) ?? text(parsed.message)
      const desc = text(parsed.description)
      if (err) throw new PurpleAirError(`PurpleAir error: ${err}${desc ? ` — ${desc}` : ""} (HTTP ${res.status})`)
    }
    throw new PurpleAirError(`PurpleAir responded HTTP ${res.status}${body.trim() ? `: ${body.trim().slice(0, 200)}` : ""}`)
  }
  if (parsed === null) throw new PurpleAirError("PurpleAir returned invalid JSON")
  return parsed
}

export interface BboxQuery {
  nwLat: number
  nwLon: number
  seLat: number
  seLon: number
  fields?: string
  locationType?: 0 | 1
  limit?: number
}

export async function searchSensors(q: BboxQuery): Promise<string> {
  for (const [label, v] of [["nw_lat", q.nwLat], ["se_lat", q.seLat]] as const) {
    if (!Number.isFinite(v) || v < -90 || v > 90) throw new PurpleAirError(`${label} must be from -90 to 90`)
  }
  for (const [label, v] of [["nw_lon", q.nwLon], ["se_lon", q.seLon]] as const) {
    if (!Number.isFinite(v) || v < -180 || v > 180) throw new PurpleAirError(`${label} must be from -180 to 180`)
  }
  if (q.nwLat <= q.seLat) throw new PurpleAirError("nw_lat must be greater than se_lat (give the north-west corner first)")
  if (q.nwLon >= q.seLon) {
    throw new PurpleAirError("nw_lon must be less than se_lon (give the north-west corner first; boxes crossing the antimeridian are not supported)")
  }
  if (q.locationType !== undefined && q.locationType !== 0 && q.locationType !== 1) {
    throw new PurpleAirError("location_type must be 0 (outside) or 1 (inside)")
  }
  const fields = parseFields(q.fields, DEFAULT_FIELDS)
  const limit = q.limit ?? 25
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new PurpleAirError("limit must be an integer from 1 to 200")

  const params = new URLSearchParams({
    fields: fields.join(","),
    nwlat: String(q.nwLat),
    nwlng: String(q.nwLon),
    selat: String(q.seLat),
    selng: String(q.seLon),
  })
  if (q.locationType !== undefined) params.set("location_type", String(q.locationType))

  const payload = await request("/sensors", params)
  if (!isRecord(payload) || !Array.isArray(payload.fields) || !Array.isArray(payload.data)) {
    throw new PurpleAirError("PurpleAir returned an unexpected sensors response")
  }
  const cols = payload.fields.map((f) => String(f))
  const wanted = new Set(["sensor_index", ...fields])
  const keep = cols.map((c, i) => ({ c, i })).filter(({ c }) => wanted.has(c))
  const idCol = keep.find(({ c }) => c === "sensor_index")
  if (!idCol) throw new PurpleAirError("PurpleAir sensors response has no sensor_index column")
  const rows = payload.data.filter((r): r is unknown[] => Array.isArray(r))
  if (rows.length === 0) {
    return `PurpleAir — no sensors found in bbox lat ${q.seLat}..${q.nwLat}, lon ${q.nwLon}..${q.seLon}.`
  }
  const shown = rows.slice(0, limit)
  const lines = shown.map((row) => {
    const rest = keep
      .filter(({ c }) => c !== "sensor_index")
      .map(({ c, i }) => `${c}=${fmt(c, row[i])}`)
      .join(", ")
    return `- ${cell(row[idCol.i])}: ${rest}`
  })
  const head = `PurpleAir — sensors in bbox lat ${q.seLat}..${q.nwLat}, lon ${q.nwLon}..${q.seLon} (showing ${shown.length} of ${rows.length})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function getSensor(sensorIndex: number, fieldsInput?: string): Promise<string> {
  if (!Number.isInteger(sensorIndex) || sensorIndex < 1) throw new PurpleAirError("sensor_index must be a positive integer")
  const fields = parseFields(fieldsInput, DEFAULT_FIELDS)
  const payload = await request(`/sensors/${sensorIndex}`, new URLSearchParams({ fields: fields.join(",") }))
  if (!isRecord(payload) || !isRecord(payload.sensor)) throw new PurpleAirError("PurpleAir returned an unexpected sensor response")
  const wanted = new Set(["sensor_index", ...fields])
  const entries = Object.entries(payload.sensor).filter(([k]) => wanted.has(k))
  if (entries.length === 0) throw new PurpleAirError(`PurpleAir sensor ${sensorIndex} returned no data`)
  const lines = entries.map(([k, v]) => `- ${k}: ${fmt(k, v)}`)
  return limitText(`PurpleAir — sensor ${sensorIndex}\n${lines.join("\n")}`)
}

export async function sensorHistory(
  sensorIndex: number,
  hours = 24,
  averageMinutes = 60,
  fieldsInput?: string,
  nowMs = Date.now()
): Promise<string> {
  if (!Number.isInteger(sensorIndex) || sensorIndex < 1) throw new PurpleAirError("sensor_index must be a positive integer")
  const maxDays = AVERAGE_MAX_DAYS[averageMinutes]
  if (maxDays === undefined) {
    throw new PurpleAirError("average_minutes must be one of 0, 10, 30, 60, 360 or 1440 (real-time, 10 min, 30 min, 1 h, 6 h, 1 day)")
  }
  if (!Number.isFinite(hours) || hours <= 0) throw new PurpleAirError("hours must be greater than 0")
  if (hours > maxDays * 24) {
    throw new PurpleAirError(`With average_minutes=${averageMinutes}, PurpleAir returns at most ${maxDays} days of history (hours <= ${maxDays * 24})`)
  }
  const fields = parseFields(fieldsInput, "pm2.5_atm")

  const end = Math.floor(nowMs / 1000) - 60
  const start = end - Math.round(hours * 3600)
  const params = new URLSearchParams({
    fields: fields.join(","),
    start_timestamp: String(start),
    end_timestamp: String(end),
    average: String(averageMinutes),
  })
  const payload = await request(`/sensors/${sensorIndex}/history`, params)
  if (!isRecord(payload) || !Array.isArray(payload.fields) || !Array.isArray(payload.data)) {
    throw new PurpleAirError("PurpleAir returned an unexpected history response")
  }
  const cols = payload.fields.map((f) => String(f))
  const tsIdx = cols.findIndex((c) => c === "time_stamp" || c === "timestamp")
  const rows = payload.data.filter((r): r is unknown[] => Array.isArray(r))
  const head = `PurpleAir — sensor ${sensorIndex} history, last ${hours}h, average ${averageMinutes} min (${rows.length} point(s))`
  if (rows.length === 0) return `${head}: no data in this window (sensor may be offline or the window exceeds retention).`
  const lines = rows.map((row) => {
    if (tsIdx < 0) return `- ${row.map((v, i) => `${cols[i] ?? i}=${cell(v)}`).join(", ")}`
    const ts = Number(row[tsIdx])
    const stamp = Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : cell(row[tsIdx])
    const vals = cols
      .map((c, i) => [c, row[i]] as const)
      .filter((_, i) => i !== tsIdx)
      .map(([c, v]) => `${c}=${cell(v)}`)
      .join(", ")
    return `- ${stamp}: ${vals || "n/a"}`
  })
  return limitText(`${head}\n${lines.join("\n")}`)
}
