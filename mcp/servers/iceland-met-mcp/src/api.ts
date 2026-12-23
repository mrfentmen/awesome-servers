/**
 * Icelandic Met Office (Veðurstofa Íslands) — api.vedur.is + xmlweather.vedur.is.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - Weather stations: https://api.vedur.is/weather/stations?active=true&station_type=sj
 *  - Latest AWS observations: https://api.vedur.is/weather/observations/aws/10min/latest?parameters=basic&station_id=1470
 *  - Forecasts: https://xmlweather.vedur.is/?op_w=xml&type=forec&lang=en&view=xml&ids=1470
 */
const UA = "awesome-servers-mcp/1.0 (iceland-met-mcp)"
const API = "https://api.vedur.is"
const MAX_TEXT = 18000

export class IcelandMetError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "*/*" },
      signal: AbortSignal.timeout(25000),
    })
  } catch (e) {
    throw new IcelandMetError(`Iceland Met Office request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new IcelandMetError(`Iceland Met Office responded HTTP ${res.status}`)
  return res.text()
}

async function fetchJson(url: string): Promise<unknown> {
  const body = await fetchText(url)
  try {
    return JSON.parse(body)
  } catch {
    throw new IcelandMetError("Iceland Met Office returned invalid JSON")
  }
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v)
  return null
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim()
}

function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1].replace(/<[^>]+>/g, "")) : ""
}

function attr(block: string, name: string): string {
  const m = block.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`))
  return m ? decode(m[1]) : ""
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkStationId(id: string): string {
  const s = id.trim()
  if (!/^\d{1,6}$/.test(s)) throw new IcelandMetError("station_id must be a numeric station ID such as 1470")
  return s
}

export interface Station {
  station: string
  name: string
  abbr: string
  type: string
  lat: number | null
  lon: number | null
  ele: number | null
}

export function parseStations(payload: unknown): Station[] {
  if (!Array.isArray(payload)) throw new IcelandMetError("Iceland Met Office returned an unexpected station list")
  const out: Station[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    const station = str(o.station)
    if (!station) continue
    out.push({
      station,
      name: str(o.name),
      abbr: str(o.abbr),
      type: str(o.type),
      lat: num(o.lat),
      lon: num(o.lon),
      ele: num(o.ele),
    })
  }
  if (out.length === 0) throw new IcelandMetError("Iceland Met Office returned no weather stations")
  return out
}

export interface Observation {
  station: string
  name: string
  time: string
  t: number | null
  tx: number | null
  tn: number | null
  rh: number | null
  td: number | null
  f: number | null
  fg: number | null
  d: number | null
  dTxt: string
  ps: number | null
  p: number | null
  r: number | null
}

export function parseObservations(payload: unknown): Observation[] {
  if (!Array.isArray(payload)) throw new IcelandMetError("Iceland Met Office returned an unexpected observation list")
  const out: Observation[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    const station = str(o.station)
    if (!station) continue
    out.push({
      station,
      name: str(o.name),
      time: str(o.time),
      t: num(o.t),
      tx: num(o.tx),
      tn: num(o.tn),
      rh: num(o.rh),
      td: num(o.td),
      f: num(o.f),
      fg: num(o.fg),
      d: num(o.d),
      dTxt: str(o.d_txt),
      ps: num(o.ps),
      p: num(o.p),
      r: num(o.r),
    })
  }
  if (out.length === 0) throw new IcelandMetError("Iceland Met Office returned no observations for this station")
  return out
}

export interface ForecastStep {
  time: string
  tempC: number | null
  windMs: number | null
  windDir: string
  weather: string
}

export function parseForecast(xml: string): { name: string; stationId: string; steps: ForecastStep[] } {
  if (!/<forecasts\b/.test(xml)) throw new IcelandMetError("Iceland Met Office forecast did not return XML")
  const st = xml.match(/<station\b([^>]*)>([\s\S]*?)<\/station>/)
  if (!st) throw new IcelandMetError("Iceland Met Office forecast has no station data for this ID")
  const stationId = attr(st[1], "id")
  const body = st[2]
  const steps: ForecastStep[] = []
  for (const m of body.matchAll(/<forecast\b[^>]*>([\s\S]*?)<\/forecast>/g)) {
    const b = m[1]
    const ftime = tag(b, "ftime")
    if (!ftime) continue
    steps.push({
      time: ftime,
      tempC: num(tag(b, "T")),
      windMs: num(tag(b, "F")),
      windDir: tag(b, "D"),
      weather: tag(b, "W"),
    })
  }
  if (steps.length === 0) throw new IcelandMetError("Iceland Met Office forecast has no forecast steps")
  return { name: tag(body, "name"), stationId, steps }
}

export async function listStations(query?: string, limit = 30): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new IcelandMetError("limit must be an integer from 1 to 200")
  const stations = parseStations(await fetchJson(`${API}/weather/stations?active=true&station_type=sj`))
  stations.sort((a, b) => a.name.localeCompare(b.name))
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? stations.filter((s) => s.name.toLowerCase().includes(q) || s.abbr.toLowerCase().includes(q) || s.station === q)
    : stations
  if (list.length === 0) throw new IcelandMetError(`No Icelandic weather station matches "${query}"`)
  const shown = list.slice(0, limit)
  const lines = shown.map((s) => {
    const where =
      s.lat !== null && s.lon !== null
        ? ` (${s.lat.toFixed(3)}, ${s.lon.toFixed(3)}${s.ele !== null ? `, ${s.ele} m` : ""})`
        : ""
    return `- ${s.station}: ${s.name || "unnamed"}${s.abbr ? ` [${s.abbr}]` : ""}${where}`
  })
  return limitText(`Iceland Met Office — stations${q ? ` matching "${query}"` : ""} (showing ${shown.length} of ${list.length})\n${lines.join("\n")}`)
}

export async function latestObservations(stationId: string, parameters = "basic"): Promise<string> {
  const sid = checkStationId(stationId)
  const p = parameters.trim()
  if (!/^[a-z0-9_,]{1,60}$/i.test(p)) throw new IcelandMetError("parameters must look like basic or t,f,rh")
  const rows = parseObservations(
    await fetchJson(`${API}/weather/observations/aws/10min/latest?parameters=${encodeURIComponent(p)}&station_id=${sid}`)
  )
  const lines = rows.map((o) => {
    const parts: string[] = []
    if (o.t !== null) parts.push(`${o.t} °C`)
    if (o.tx !== null || o.tn !== null) parts.push(`max ${o.tx ?? "?"} °C / min ${o.tn ?? "?"} °C`)
    if (o.f !== null || o.fg !== null) {
      const dir = o.dTxt || (o.d !== null ? `${o.d}°` : "")
      parts.push(`wind ${o.f ?? "?"} m/s${dir ? ` ${dir}` : ""}${o.fg !== null ? ` (gust ${o.fg})` : ""}`)
    }
    if (o.rh !== null) parts.push(`humidity ${o.rh}%`)
    if (o.td !== null) parts.push(`dew point ${o.td} °C`)
    const pressure = o.ps ?? o.p
    if (pressure !== null) parts.push(`pressure ${pressure} hPa`)
    if (o.r !== null) parts.push(`precip ${o.r} mm`)
    return `- ${o.name || "station"} (${o.station}) at ${o.time || "?"}: ${parts.join(", ") || "no values"}`
  })
  return limitText(`Iceland Met Office — latest observations\n${lines.join("\n")}`)
}

export async function forecast(stationId: string, steps = 24): Promise<string> {
  const sid = checkStationId(stationId)
  if (!Number.isInteger(steps) || steps < 1 || steps > 60) throw new IcelandMetError("steps must be an integer from 1 to 60")
  const xml = await fetchText(`https://xmlweather.vedur.is/?op_w=xml&type=forec&lang=en&view=xml&ids=${sid}`)
  const out = parseForecast(xml)
  const picked = out.steps.slice(0, steps)
  const lines = picked.map(
    (s) => `- ${s.time}: ${s.tempC ?? "?"} °C, wind ${s.windMs ?? "?"} m/s${s.windDir ? ` ${s.windDir}` : ""}, ${s.weather || "n/a"}`
  )
  return limitText(`Iceland Met Office — forecast for ${out.name || "station"} (station ${out.stationId || sid})\n${lines.join("\n")}`)
}
