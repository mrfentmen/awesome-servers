/**
 * meteo.lt — Lithuanian Hydrometeorological Service open data API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources (documented at https://api.meteo.lt/):
 *  - Stations: https://api.meteo.lt/v1/stations and /stations/{code}/observations...
 *  - Places and forecasts: https://api.meteo.lt/v1/places/{code}/forecasts/long-term
 *  - Hydrology: https://api.meteo.lt/v1/hydro-stations and /hydro-stations/{code}/observations/measured/{date}
 */
const UA = "awesome-servers-mcp/1.0 (meteo-lt-mcp)"
const BASE = "https://api.meteo.lt/v1"
const MAX_TEXT = 18000

export class MeteoLtError extends Error {}

type Json = Record<string, unknown>

async function fetchJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new MeteoLtError(`Meteo.lt request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new MeteoLtError(`Meteo.lt responded HTTP ${res.status}`)
  const body = await res.text()
  try {
    return JSON.parse(body)
  } catch {
    throw new MeteoLtError("Meteo.lt returned invalid JSON")
  }
}

function str(v: unknown): string {
  if (typeof v === "number") return String(v)
  return typeof v === "string" ? v.trim() : ""
}

function numText(v: unknown, unit = ""): string {
  if (typeof v === "number" && Number.isFinite(v)) return `${v}${unit ? ` ${unit}` : ""}`
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return `${v.trim()}${unit ? ` ${unit}` : ""}`
  return "n/a"
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkLimit(limit: number, max: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > max) {
    throw new MeteoLtError(`limit must be an integer from 1 to ${max}`)
  }
}

function checkCode(input: string, label: string): string {
  const c = input.trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(c)) throw new MeteoLtError(`${label} code is not valid: "${input}"`)
  return c
}

export function checkDate(input: string): string {
  const s = input.trim()
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) throw new MeteoLtError("date must be YYYY-MM-DD (for example 2026-12-22)")
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (y < 2000 || y > 2100 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new MeteoLtError(`invalid date "${input}"`)
  }
  return s
}

function coords(o: Json): string {
  const c = o.coordinates
  if (typeof c !== "object" || c === null) return "n/a"
  const cc = c as Json
  const lat = numText(cc.latitude)
  const lon = numText(cc.longitude)
  return lat === "n/a" || lon === "n/a" ? "n/a" : `${lat}, ${lon}`
}

function obsLine(timeKey: string, o: Json, withSnow = false): string {
  const parts = [
    `${numText(o.airTemperature)} °C`,
    `feels ${numText(o.feelsLikeTemperature)} °C`,
    `wind ${numText(o.windDirection)}° ${numText(o.windSpeed)} m/s${typeof o.windGust === "number" ? ` (gust ${o.windGust})` : ""}`,
    `humidity ${numText(o.relativeHumidity, "%")}`,
    `pressure ${numText(o.seaLevelPressure, "hPa")}`,
    `precip ${numText(o.precipitation, "mm")}`,
    `cloud ${numText(o.cloudCover, "%")}`,
  ]
  if (withSnow) parts.push(`snow ${numText(o.snowDepth, "cm")}`)
  parts.push(str(o.conditionCode) || "condition n/a")
  return `- ${str(o[timeKey]) || "time n/a"}: ${parts.join(", ")}`
}

export async function listStations(query?: string, limit = 50): Promise<string> {
  checkLimit(limit, 200)
  const payload = await fetchJson(`${BASE}/stations`)
  if (!Array.isArray(payload)) throw new MeteoLtError("Meteo.lt returned an unexpected station list")
  const rows = payload as Json[]
  const q = (query ?? "").trim().toLowerCase()
  const list = q ? rows.filter((r) => `${str(r.code)} ${str(r.name)}`.toLowerCase().includes(q)) : rows
  if (list.length === 0) throw new MeteoLtError(`No meteo.lt station matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => `- ${str(r.code)}: ${str(r.name)} (${coords(r)})`)
  return limitText(
    `Meteo.lt — weather stations (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function stationInfo(station: string): Promise<string> {
  const code = checkCode(station, "station")
  const payload = await fetchJson(`${BASE}/stations/${encodeURIComponent(code)}`)
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new MeteoLtError(`Meteo.lt returned an unexpected station for "${station}"`)
  }
  const o = payload as Json
  return limitText(
    [
      `Meteo.lt — station ${str(o.code) || code}`,
      `- name: ${str(o.name) || "n/a"}`,
      `- type: ${str(o.type) || "n/a"}`,
      `- coordinates (lat, lon): ${coords(o)}`,
    ].join("\n")
  )
}

export async function latestObservations(station: string): Promise<string> {
  const code = checkCode(station, "station")
  const payload = await fetchJson(`${BASE}/stations/${encodeURIComponent(code)}/observations/latest`)
  if (typeof payload !== "object" || payload === null) throw new MeteoLtError("Meteo.lt returned an unexpected observation response")
  const o = payload as Json
  const st = (o.station ?? {}) as Json
  const rows = Array.isArray(o.observations) ? (o.observations as Json[]) : []
  if (rows.length === 0) throw new MeteoLtError(`Meteo.lt returned no latest observations for station "${station}"`)
  const lines = rows.map((r) => obsLine("observationTimeUtc", r, true))
  return limitText(`Meteo.lt — latest observations at ${str(st.name) || code} (${str(st.code) || code})\n${lines.join("\n")}`)
}

export async function observationsByDate(station: string, date: string): Promise<string> {
  const code = checkCode(station, "station")
  const day = checkDate(date)
  const payload = await fetchJson(`${BASE}/stations/${encodeURIComponent(code)}/observations/${day}`)
  if (typeof payload !== "object" || payload === null) throw new MeteoLtError("Meteo.lt returned an unexpected observation response")
  const o = payload as Json
  const st = (o.station ?? {}) as Json
  const rows = Array.isArray(o.observations) ? (o.observations as Json[]) : []
  if (rows.length === 0) throw new MeteoLtError(`Meteo.lt returned no observations for station "${station}" on ${day}`)
  const lines = rows.map((r) => obsLine("observationTimeUtc", r, true))
  return limitText(
    `Meteo.lt — hourly observations at ${str(st.name) || code} (${str(st.code) || code}) on ${day} (${rows.length} records)\n${lines.join("\n")}`
  )
}

export async function listPlaces(query?: string, limit = 50): Promise<string> {
  checkLimit(limit, 200)
  const payload = await fetchJson(`${BASE}/places`)
  if (!Array.isArray(payload)) throw new MeteoLtError("Meteo.lt returned an unexpected place list")
  const rows = payload as Json[]
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) => `${str(r.code)} ${str(r.name)} ${str(r.administrativeDivision)}`.toLowerCase().includes(q))
    : rows
  if (list.length === 0) throw new MeteoLtError(`No meteo.lt place matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const admin = str(r.administrativeDivision)
    return `- ${str(r.code)}: ${str(r.name)}${admin ? ` (${admin})` : ""} — ${coords(r)}`
  })
  return limitText(
    `Meteo.lt — forecast places (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function placeInfo(place: string): Promise<string> {
  const code = checkCode(place, "place")
  const payload = await fetchJson(`${BASE}/places/${encodeURIComponent(code)}`)
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new MeteoLtError(`Meteo.lt returned an unexpected place for "${place}"`)
  }
  const o = payload as Json
  return limitText(
    [
      `Meteo.lt — place ${str(o.code) || code}`,
      `- name: ${str(o.name) || "n/a"}`,
      `- administrative division: ${str(o.administrativeDivision) || "n/a"}`,
      `- country: ${str(o.country) || "n/a"}${str(o.countryCode) ? ` (${str(o.countryCode)})` : ""}`,
      `- coordinates (lat, lon): ${coords(o)}`,
    ].join("\n")
  )
}

export async function placeForecast(place: string, hours = 12): Promise<string> {
  const code = checkCode(place, "place")
  if (!Number.isInteger(hours) || hours < 1 || hours > 48) throw new MeteoLtError("hours must be an integer from 1 to 48")
  const payload = await fetchJson(`${BASE}/places/${encodeURIComponent(code)}/forecasts/long-term`)
  if (typeof payload !== "object" || payload === null) throw new MeteoLtError("Meteo.lt returned an unexpected forecast response")
  const o = payload as Json
  const p = (o.place ?? {}) as Json
  const rows = Array.isArray(o.forecastTimestamps) ? (o.forecastTimestamps as Json[]) : []
  if (rows.length === 0) throw new MeteoLtError(`Meteo.lt returned no forecast for place "${place}"`)
  const picked = rows.slice(0, hours)
  const lines = picked.map((r) => obsLine("forecastTimeUtc", r, false))
  return limitText(
    `Meteo.lt — long-term forecast for ${str(p.name) || code} (${str(p.code) || code}), created ${str(o.forecastCreationTimeUtc) || "?"} (next ${picked.length} of ${rows.length} hourly steps)\n${lines.join("\n")}`
  )
}

export async function listHydroStations(query?: string, limit = 50): Promise<string> {
  checkLimit(limit, 200)
  const payload = await fetchJson(`${BASE}/hydro-stations`)
  if (!Array.isArray(payload)) throw new MeteoLtError("Meteo.lt returned an unexpected hydrological station list")
  const rows = payload as Json[]
  const q = (query ?? "").trim().toLowerCase()
  const list = q ? rows.filter((r) => `${str(r.code)} ${str(r.name)} ${str(r.waterBody)}`.toLowerCase().includes(q)) : rows
  if (list.length === 0) throw new MeteoLtError(`No meteo.lt hydrological station matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => `- ${str(r.code)}: ${str(r.name)} — ${str(r.waterBody) || "water body n/a"} (${coords(r)})`)
  return limitText(
    `Meteo.lt — hydrological stations (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function hydroObservations(station: string, date: string): Promise<string> {
  const code = checkCode(station, "station")
  const day = checkDate(date)
  const payload = await fetchJson(`${BASE}/hydro-stations/${encodeURIComponent(code)}/observations/measured/${day}`)
  if (typeof payload !== "object" || payload === null) throw new MeteoLtError("Meteo.lt returned an unexpected hydrological response")
  const o = payload as Json
  const st = (o.station ?? {}) as Json
  const rows = Array.isArray(o.observations) ? (o.observations as Json[]) : []
  if (rows.length === 0) throw new MeteoLtError(`Meteo.lt returned no hydrological observations for station "${station}" on ${day}`)
  const lines = rows.map(
    (r) =>
      `- ${str(r.observationTimeUtc) || "time n/a"}: water level ${numText(r.waterLevel, "cm")}, water temperature ${numText(r.waterTemperature, "°C")}`
  )
  return limitText(
    `Meteo.lt — hydrological observations at ${str(st.name) || code} (${str(st.code) || code}, ${str(st.waterBody) || "water body n/a"}) on ${day} (${rows.length} records)\n${lines.join("\n")}`
  )
}
