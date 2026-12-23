/**
 * Met Éireann — Ireland's national weather service.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - Current observations: https://www.met.ie/Open_Data/xml/obs_present.xml
 *  - 3-day station forecast: https://www.met.ie/Open_Data/xml/web-3Dayforecast.xml
 *  - Point forecast: https://openaccess.pf.api.met.ie/metno-wdb2ts/locationforecast?lat=..;long=..
 *  - Station reports: https://prodapi.metweb.ie/observations/{station}/today
 */
const UA = "awesome-servers-mcp/1.0 (met-eireann-mcp)"
const MAX_TEXT = 18000

export class MetEireannError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "*/*" },
      signal: AbortSignal.timeout(25000),
    })
  } catch (e) {
    throw new MetEireannError(`Met Éireann request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new MetEireannError(`Met Éireann responded HTTP ${res.status}`)
  return res.text()
}

async function fetchJson(url: string): Promise<unknown> {
  const body = await fetchText(url)
  try {
    return JSON.parse(body)
  } catch {
    throw new MetEireannError("Met Éireann returned invalid JSON")
  }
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

function numText(raw: string): number | null {
  if (!raw) return null
  const n = Number(raw.replace(/,/g, ""))
  return Number.isFinite(n) ? n : null
}

function tagNum(block: string, name: string): number | null {
  return numText(tag(block, name))
}

function attr(block: string, name: string): string {
  const m = block.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`))
  return m ? decode(m[1]) : ""
}

function attrNum(block: string, name: string): number | null {
  return numText(attr(block, name))
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface PresentStation {
  name: string
  tempC: number | null
  symbol: string
  weatherText: string
  windKts: number | null
  windDir: string
  humidityPct: number | null
  rainfall: string
  pressureHpa: number | null
}

export function parsePresent(xml: string): { time: string; stations: PresentStation[] } {
  if (!/<observations\b/.test(xml)) throw new MetEireannError("Met Éireann observations feed did not return XML")
  const root = xml.match(/<observations\b[^>]*>/)
  const time = root ? attr(root[0], "time") : ""
  const stations: PresentStation[] = []
  for (const m of xml.matchAll(/<station\b([^>]*)>([\s\S]*?)<\/station>/g)) {
    const name = attr(m[1], "name")
    const body = m[2]
    if (!name) continue
    const rainRaw = tag(body, "rainfall")
    const rainShort = rainRaw.split(/\s+/)[0] ?? ""
    const rainNum = numText(rainShort)
    stations.push({
      name,
      tempC: tagNum(body, "temp"),
      symbol: tag(body, "symbol").replace(/\.png$/i, ""),
      weatherText: tag(body, "weather_text"),
      windKts: tagNum(body, "wind_speed"),
      windDir: tag(body, "wind_direction"),
      humidityPct: tagNum(body, "humidity"),
      rainfall: rainNum !== null ? `${rainShort} mm/h` : rainShort || "n/a",
      pressureHpa: tagNum(body, "pressure"),
    })
  }
  if (stations.length === 0) throw new MetEireannError("Met Éireann observations feed has no stations")
  return { time, stations }
}

export interface ThreeDayDay {
  date: string
  minC: number | null
  maxC: number | null
  weather: string
  weatherNight: string
  windKts: number | null
  windDir: string
  windNightKts: number | null
  windDirNight: string
}

export interface ThreeDayStation {
  id: string
  location: string
  days: ThreeDayDay[]
}

export function parseThreeDay(xml: string): { time: string; issued: string; stations: ThreeDayStation[] } {
  const root = xml.match(/<forecast\b[^>]*>/)
  if (!root) throw new MetEireannError("Met Éireann 3-day forecast did not return XML")
  const stations: ThreeDayStation[] = []
  for (const m of xml.matchAll(/<station\b[^>]*>([\s\S]*?)<\/station>/g)) {
    const body = m[1]
    const location = tag(body, "location")
    const days: ThreeDayDay[] = []
    for (const d of body.matchAll(/<day\b[^>]*>([\s\S]*?)<\/day>/g)) {
      const db = d[1]
      days.push({
        date: tag(db, "date").slice(0, 10),
        minC: tagNum(db, "min_temp"),
        maxC: tagNum(db, "max_temp"),
        weather: tag(db, "weather").replace(/\.png$/i, ""),
        weatherNight: tag(db, "weather_night").replace(/\.png$/i, ""),
        windKts: tagNum(db, "wind_speed"),
        windDir: tag(db, "wind_dir"),
        windNightKts: tagNum(db, "wind_speed_night"),
        windDirNight: tag(db, "wind_dir_night"),
      })
    }
    stations.push({ id: tag(body, "id"), location, days })
  }
  if (stations.length === 0) throw new MetEireannError("Met Éireann 3-day forecast has no stations")
  return { time: attr(root[0], "time"), issued: attr(root[0], "issued"), stations }
}

export interface PointStep {
  from: string
  to: string
  tempC: number | null
  windDir: string
  windSpeedMs: number | null
  windGustMs: number | null
  humidityPct: number | null
  pressureHpa: number | null
  precipMm: number | null
  symbol: string
}

export function parsePointForecast(xml: string): PointStep[] {
  if (!/<weatherdata\b/.test(xml)) throw new MetEireannError("Met Éireann point forecast did not return XML")
  const steps: PointStep[] = []
  for (const m of xml.matchAll(/<time\b([^>]*)>([\s\S]*?)<\/time>/g)) {
    const a = m[1]
    const body = m[2]
    const temp = body.match(/<temperature\b([^>]*)\/>/)
    if (!temp) continue
    const windDir = body.match(/<windDirection\b([^>]*)\/>/)
    const windSpeed = body.match(/<windSpeed\b([^>]*)\/>/)
    const windGust = body.match(/<windGust\b([^>]*)\/>/)
    const humidity = body.match(/<humidity\b([^>]*)\/>/)
    const pressure = body.match(/<pressure\b([^>]*)\/>/)
    const precip = body.match(/<precipitation\b([^>]*)\/>/)
    const symbol = body.match(/<symbol\b([^>]*)\/>/)
    steps.push({
      from: attr(a, "from"),
      to: attr(a, "to"),
      tempC: attrNum(temp[1], "value"),
      windDir: windDir ? attr(windDir[1], "name") || `${attr(windDir[1], "deg")}°` : "",
      windSpeedMs: windSpeed ? attrNum(windSpeed[1], "mps") : null,
      windGustMs: windGust ? attrNum(windGust[1], "mps") : null,
      humidityPct: humidity ? attrNum(humidity[1], "value") : null,
      pressureHpa: pressure ? attrNum(pressure[1], "value") : null,
      precipMm: precip ? attrNum(precip[1], "value") : null,
      symbol: symbol ? attr(symbol[1], "name") || attr(symbol[1], "id") : "",
    })
  }
  if (steps.length === 0) throw new MetEireannError("Met Éireann point forecast has no time steps")
  return steps
}

export interface StationReport {
  name: string
  temperature: string
  weather: string
  windSpeed: string
  windGust: string
  windDir: string
  humidity: string
  rainfall: string
  pressure: string
  date: string
  time: string
}

function str(v: unknown): string {
  if (typeof v === "number") return String(v)
  return typeof v === "string" ? v.trim() : ""
}

export function parseStationToday(payload: unknown): StationReport[] {
  if (!Array.isArray(payload)) throw new MetEireannError("Met Éireann station report did not return a list")
  const out: StationReport[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    out.push({
      name: str(o.name),
      temperature: str(o.temperature),
      weather: str(o.weatherDescription) || str(o.text).replace(/"/g, ""),
      windSpeed: str(o.windSpeed),
      windGust: str(o.windGust),
      windDir: str(o.cardinalWindDirection),
      humidity: str(o.humidity),
      rainfall: str(o.rainfall),
      pressure: str(o.pressure),
      date: str(o.date),
      time: str(o.reportTime),
    })
  }
  if (out.length === 0) throw new MetEireannError("Met Éireann station report is empty")
  return out
}

export async function currentObservations(station?: string): Promise<string> {
  const { time, stations } = parsePresent(await fetchText("https://www.met.ie/Open_Data/xml/obs_present.xml"))
  const q = (station ?? "").trim().toLowerCase()
  const list = q ? stations.filter((s) => s.name.toLowerCase().includes(q)) : stations
  if (list.length === 0) throw new MetEireannError(`No Met Éireann station matches "${station}"`)
  const lines = list.map((s) => {
    const parts = [
      s.tempC !== null ? `${s.tempC} °C` : "temp n/a",
      s.weatherText || s.symbol || "weather n/a",
      `wind ${s.windKts ?? "?"} kts ${s.windDir || "?"}`.trim(),
      `humidity ${s.humidityPct ?? "?"}%`,
      `rain ${s.rainfall}`,
      `pressure ${s.pressureHpa ?? "?"} hPa`,
    ]
    return `- ${s.name}: ${parts.join(", ")}`
  })
  return limitText(`Met Éireann — current observations (${time || "time unknown"})\n${lines.join("\n")}`)
}

export async function threeDayForecast(station?: string): Promise<string> {
  const { time, issued, stations } = parseThreeDay(await fetchText("https://www.met.ie/Open_Data/xml/web-3Dayforecast.xml"))
  const q = (station ?? "").trim().toLowerCase()
  const list = q ? stations.filter((s) => s.location.toLowerCase().includes(q)) : stations
  if (list.length === 0) throw new MetEireannError(`No Met Éireann forecast station matches "${station}"`)
  const parts: string[] = [`Met Éireann — 3-day forecast (forecast ${time || "?"}, issued ${issued || "?"})`]
  for (const s of list) {
    parts.push(`${s.location}${s.id ? ` (${s.id})` : ""}`)
    for (const d of s.days) {
      parts.push(
        `- ${d.date || "date n/a"}: min ${d.minC ?? "?"} °C, max ${d.maxC ?? "?"} °C, ${d.weather || "n/a"}` +
          (d.weatherNight ? ` (night ${d.weatherNight})` : "") +
          `, wind ${d.windKts ?? "?"} kts ${d.windDir || "?"}` +
          (d.windNightKts !== null || d.windDirNight ? ` (night ${d.windNightKts ?? "?"} kts ${d.windDirNight || "?"})` : "")
      )
    }
  }
  return limitText(parts.join("\n"))
}

export async function pointForecast(lat: number, lon: number, hours = 12): Promise<string> {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new MetEireannError("lat must be between -90 and 90")
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new MetEireannError("lon must be between -180 and 180")
  if (!Number.isInteger(hours) || hours < 1 || hours > 48) throw new MetEireannError("hours must be an integer from 1 to 48")
  const url = `https://openaccess.pf.api.met.ie/metno-wdb2ts/locationforecast?lat=${lat.toFixed(4)};long=${lon.toFixed(4)}`
  const steps = parsePointForecast(await fetchText(url)).filter((s) => s.tempC !== null).slice(0, hours)
  if (steps.length === 0) throw new MetEireannError("Met Éireann point forecast has no usable steps")
  const lines = steps.map(
    (s) =>
      `- ${s.from}: ${s.tempC} °C, wind ${s.windDir || "?"} ${s.windSpeedMs ?? "?"} m/s` +
      (s.windGustMs !== null ? ` (gust ${s.windGustMs})` : "") +
      `, humidity ${s.humidityPct ?? "?"}%, pressure ${s.pressureHpa ?? "?"} hPa, precip ${s.precipMm ?? "?"} mm, ${s.symbol || "n/a"}`
  )
  return limitText(`Met Éireann — point forecast for ${lat.toFixed(4)}, ${lon.toFixed(4)} (next ${steps.length} steps)\n${lines.join("\n")}`)
}

export async function stationHistory(station: string, reports = 12): Promise<string> {
  const slug = station.trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug)) throw new MetEireannError("station must be a station name such as dublin, cork or galway")
  if (!Number.isInteger(reports) || reports < 1 || reports > 48) throw new MetEireannError("reports must be an integer from 1 to 48")
  const rows = parseStationToday(await fetchJson(`https://prodapi.metweb.ie/observations/${encodeURIComponent(slug)}/today`))
  const picked = rows.slice(-reports)
  const lines = picked.map((r) => {
    const wind = [r.windSpeed, "km/h", r.windDir].filter(Boolean).join(" ")
    return (
      `- ${r.time || "?"} — ${r.name}: ${r.temperature || "?"} °C, ${r.weather || "n/a"}, wind ${wind || "?"}` +
      (r.windGust ? ` (gust ${r.windGust})` : "") +
      `, humidity ${r.humidity || "?"}%, rain ${r.rainfall || "?"} mm, pressure ${r.pressure || "?"} hPa`
    )
  })
  const date = picked[picked.length - 1]?.date || "today"
  return limitText(`Met Éireann — ${slug} reports for ${date} (latest ${picked.length})\n${lines.join("\n")}`)
}

export function resetCache(): void {
  // No cache is kept: every call reads the current feed.
}
