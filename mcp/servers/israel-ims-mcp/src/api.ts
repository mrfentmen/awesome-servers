/**
 * Israel Meteorological Service (IMS) — official XML feeds.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - Real-time station observations: https://ims.gov.il/sites/default/files/ims_data/xml_files/imslasthour.xml
 *  - 6-hourly city forecast (1 week): https://ims.gov.il/sites/default/files/ims_data/xml_files/isr_cities_1week_6hr_forecast.xml
 */
const UA = "awesome-servers-mcp/1.0 (israel-ims-mcp)"
const OBS_URL = "https://ims.gov.il/sites/default/files/ims_data/xml_files/imslasthour.xml"
const FC_URL = "https://ims.gov.il/sites/default/files/ims_data/xml_files/isr_cities_1week_6hr_forecast.xml"
const MAX_TEXT = 18000

export class IsraelImsError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/xml,text/xml,*/*" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new IsraelImsError(`Israel Meteorological Service request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new IsraelImsError(`Israel Meteorological Service responded HTTP ${res.status}`)
  return res.text()
}

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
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
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface StationObs {
  name: string
  id: string
  time: string
  tempC: number | null
  humidityPct: number | null
  rainMm: number | null
  windDirDeg: number | null
  windSpeed: number | null
  windGust: number | null
}

export function parseObs(xml: string): StationObs[] {
  if (!/<RealTimeData\b/.test(xml)) throw new IsraelImsError("IMS observations feed did not return XML")
  const out: StationObs[] = []
  for (const m of xml.matchAll(/<Observation\b[^>]*>([\s\S]*?)<\/Observation>/g)) {
    const b = m[1]
    const name = tag(b, "stn_name")
    if (!name) continue
    out.push({
      name,
      id: tag(b, "stn_num"),
      time: tag(b, "time_obs"),
      tempC: numText(tag(b, "TD")),
      humidityPct: numText(tag(b, "RH")),
      rainMm: numText(tag(b, "Rain")),
      windDirDeg: numText(tag(b, "WD")),
      windSpeed: numText(tag(b, "WS")),
      windGust: numText(tag(b, "WSmax")),
    })
  }
  if (out.length === 0) throw new IsraelImsError("IMS observations feed has no stations")
  return out
}

export interface ForecastStep {
  time: string
  tempC: number | null
  minC: number | null
  maxC: number | null
  humidityPct: number | null
  windSpeed: number | null
  windDirDeg: number | null
  rainMm: number | null
  feelsLikeC: number | null
}

export interface LocationForecast {
  id: string
  name: string
  lat: number | null
  lon: number | null
  heightM: number | null
  steps: ForecastStep[]
}

export function parseForecast(xml: string): LocationForecast[] {
  if (!/<LocationForecasts\b/.test(xml)) throw new IsraelImsError("IMS forecast feed did not return XML")
  const out: LocationForecast[] = []
  for (const m of xml.matchAll(/<Location\b[^>]*>([\s\S]*?)<\/Location>/g)) {
    const b = m[1]
    const metaMatch = b.match(/<LocationMetaData\b[^>]*>([\s\S]*?)<\/LocationMetaData>/)
    if (!metaMatch) continue
    const meta = metaMatch[1]
    const name = tag(meta, "LocationNameEng")
    if (!name) continue
    const steps: ForecastStep[] = []
    for (const f of b.matchAll(/<Forecast\b[^>]*>([\s\S]*?)<\/Forecast>/g)) {
      const fb = f[1]
      const time = tag(fb, "ForecastTime")
      if (!time) continue
      steps.push({
        time,
        tempC: numText(tag(fb, "Temperature")),
        minC: numText(tag(fb, "MinTemp")),
        maxC: numText(tag(fb, "MaxTemp")),
        humidityPct: numText(tag(fb, "RelativeHumidity")),
        windSpeed: numText(tag(fb, "WindSpeed")),
        windDirDeg: numText(tag(fb, "WindDirection")),
        rainMm: numText(tag(fb, "Rain")),
        feelsLikeC: numText(tag(fb, "FeelsLike")),
      })
    }
    out.push({
      id: tag(meta, "LocationId"),
      name,
      lat: numText(tag(meta, "DisplayLat")),
      lon: numText(tag(meta, "DisplayLon")),
      heightM: numText(tag(meta, "DisplayHeight")),
      steps,
    })
  }
  if (out.length === 0) throw new IsraelImsError("IMS forecast feed has no locations")
  return out
}

export async function latestObservations(station?: string): Promise<string> {
  const all = parseObs(await fetchText(OBS_URL))
  const q = (station ?? "").trim().toLowerCase()
  const list = q ? all.filter((s) => s.name.toLowerCase().includes(q) || s.id === q) : all
  if (list.length === 0) throw new IsraelImsError(`No IMS station matches "${station}"`)
  const lines = list.map((s) => {
    const parts = [
      s.tempC !== null ? `${s.tempC} °C` : "temp n/a",
      `humidity ${s.humidityPct ?? "?"}%`,
      `rain ${s.rainMm ?? "?"} mm`,
      `wind ${s.windDirDeg ?? "?"}° ${s.windSpeed ?? "?"}${s.windGust !== null ? ` (gust ${s.windGust})` : ""}`,
    ]
    return `- ${s.name}${s.id ? ` (${s.id})` : ""} at ${s.time || "?"}: ${parts.join(", ")}`
  })
  const head = `Israel Meteorological Service — latest observations (${list.length} stations${q ? ` matching "${station}"` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function listCities(query?: string, limit = 50): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new IsraelImsError("limit must be an integer from 1 to 200")
  const all = parseForecast(await fetchText(FC_URL))
  const q = (query ?? "").trim().toLowerCase()
  const list = q ? all.filter((l) => l.name.toLowerCase().includes(q) || l.id === q) : all
  if (list.length === 0) throw new IsraelImsError(`No IMS forecast location matches "${query}"`)
  const shown = list.slice(0, limit)
  const lines = shown.map((l) => {
    const where = l.lat !== null && l.lon !== null ? ` (${l.lat}, ${l.lon}${l.heightM !== null ? `, ${l.heightM} m` : ""})` : ""
    return `- ${l.id}: ${l.name}${where}`
  })
  return limitText(`Israel Meteorological Service — forecast locations (showing ${shown.length} of ${list.length})\n${lines.join("\n")}`)
}

export async function forecast(city: string, steps = 8): Promise<string> {
  const q = city.trim().toLowerCase()
  if (q.length < 1 || q.length > 60) throw new IsraelImsError("city must be 1 to 60 characters")
  if (!Number.isInteger(steps) || steps < 1 || steps > 28) throw new IsraelImsError("steps must be an integer from 1 to 28")
  const all = parseForecast(await fetchText(FC_URL))
  const hits = all.filter((l) => l.name.toLowerCase().includes(q) || l.id === q)
  if (hits.length === 0) throw new IsraelImsError(`No IMS forecast location matches "${city}". Use list_cities to see names.`)
  const picked = hits.slice(0, 5)
  const lines: string[] = []
  for (const loc of picked) {
    const where = loc.lat !== null && loc.lon !== null ? `, ${loc.lat}, ${loc.lon}${loc.heightM !== null ? `, ${loc.heightM} m` : ""}` : ""
    lines.push(`${loc.name} (id ${loc.id}${where})`)
    const slice = loc.steps.slice(0, steps)
    if (slice.length === 0) lines.push("- no forecast steps")
    for (const s of slice) {
      const parts = [
        s.tempC !== null ? `${s.tempC} °C` : "temp n/a",
        s.minC !== null || s.maxC !== null ? `min ${s.minC ?? "?"} / max ${s.maxC ?? "?"} °C` : "",
        `humidity ${s.humidityPct ?? "?"}%`,
        `wind ${s.windDirDeg ?? "?"}° ${s.windSpeed ?? "?"}`,
        `rain ${s.rainMm ?? "?"} mm`,
        s.feelsLikeC !== null ? `feels like ${s.feelsLikeC} °C` : "",
      ].filter(Boolean)
      lines.push(`- ${s.time}: ${parts.join(", ")}`)
    }
  }
  const more = hits.length > picked.length ? ` (${hits.length - picked.length} more matching locations not shown)` : ""
  return limitText(`Israel Meteorological Service — forecast${more}\n${lines.join("\n")}`)
}
