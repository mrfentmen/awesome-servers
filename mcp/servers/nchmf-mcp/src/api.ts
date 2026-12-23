/**
 * NCHMF Vietnam — National Center for Hydro-Meteorological Forecasting.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Uses the public JSON endpoints of the Vietnam Meteorological and Hydrological
 * Administration (khituongvietnam.gov.vn), which resolve the nearest station to a
 * latitude and longitude:
 *  - Current weather: https://khituongvietnam.gov.vn/WeatherApiService/api/wetherlocal?lat=..&lon=..
 *  - Forecast:        https://khituongvietnam.gov.vn/WeatherApiService/api/forecast?lat=..&lon=..
 */
const UA = "awesome-servers-mcp/1.0 (nchmf-mcp)"
const BASE = "https://khituongvietnam.gov.vn/WeatherApiService/api"
const MAX_TEXT = 18000

export class NchmfError extends Error {}

async function getJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(25000),
    })
  } catch (e) {
    throw new NchmfError(`NCHMF request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  let data: unknown = null
  try {
    data = JSON.parse(body)
  } catch {
    data = null
  }
  if (!res.ok) throw new NchmfError(`NCHMF responded HTTP ${res.status}`)
  if (data === null) throw new NchmfError("NCHMF returned invalid JSON")
  return data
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

function checkCoords(lat: number, lon: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new NchmfError("lat must be between -90 and 90")
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new NchmfError("lon must be between -180 and 180")
}

export interface CurrentWeather {
  stationName: string
  provinceName: string
  timeObservation: string
  tempC: number | null
  humidityPct: number | null
  rainfallMm: number | null
  wind: string
  weatherText: string
}

export function parseCurrent(payload: unknown): CurrentWeather[] {
  if (!Array.isArray(payload)) throw new NchmfError("NCHMF current weather returned an unexpected response")
  const out: CurrentWeather[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    out.push({
      stationName: str(o.StationName) || str(o.Name),
      provinceName: str(o.ProvinceName),
      timeObservation: str(o.TimeObservation),
      tempC: num(o.Current_Temp),
      humidityPct: num(o.Humidity),
      rainfallMm: num(o.Rainfall),
      wind: str(o.Wind),
      weatherText: str(o.Weather_Text),
    })
  }
  if (out.length === 0) throw new NchmfError("NCHMF current weather returned no stations for this location")
  return out
}

export interface ForecastStation {
  id: string
  name: string
  province: string
  lat: number | null
  lon: number | null
}

export interface HourlyStep {
  time: string
  tempC: number | null
  speed: number | null
  direction: number | null
  precipMm: number | null
  popPct: number | null
  humidityPct: number | null
  weather: string
}

export interface DailyStep {
  date: string
  minC: number | null
  maxC: number | null
  speed: number | null
  direction: number | null
  precipMm: number | null
  popPct: number | null
  humidityPct: number | null
  weather: string
}

export function parseForecast(payload: unknown): { station: ForecastStation; hourly: HourlyStep[]; daily: DailyStep[] } {
  if (typeof payload !== "object" || payload === null) throw new NchmfError("NCHMF forecast returned an unexpected response")
  const p = payload as Record<string, unknown>
  const st = p.Station
  if (typeof st !== "object" || st === null || !Array.isArray(p.Forecasts)) {
    throw new NchmfError("NCHMF forecast returned an unexpected response")
  }
  const s = st as Record<string, unknown>
  const station: ForecastStation = {
    id: str(s.StationID),
    name: str(s.Name),
    province: str(s.ProvinceName),
    lat: num(s.StationLat),
    lon: num(s.StationLon),
  }
  const hourly: HourlyStep[] = []
  const daily: DailyStep[] = []
  for (const item of p.Forecasts) {
    if (typeof item !== "object" || item === null) continue
    const f = item as Record<string, unknown>
    const date = str(f.ForecastDate).slice(0, 10)
    if (!date) continue
    const hour = num(f.ForecastHour)
    if (hour === 99) {
      daily.push({
        date,
        minC: num(f.Tmin),
        maxC: num(f.Tmax),
        speed: num(f.Speed),
        direction: num(f.Direction),
        precipMm: num(f.Prec),
        popPct: num(f.PoP),
        humidityPct: num(f.RH),
        weather: str(f.Weather_Text),
      })
    } else if (hour !== null) {
      hourly.push({
        time: `${date} ${String(hour).padStart(2, "0")}:00`,
        tempC: num(f.T2m),
        speed: num(f.Speed),
        direction: num(f.Direction),
        precipMm: num(f.Prec),
        popPct: num(f.PoP),
        humidityPct: num(f.RH),
        weather: str(f.Weather_Text),
      })
    }
  }
  return { station, hourly, daily }
}

export async function currentWeather(lat: number, lon: number): Promise<string> {
  checkCoords(lat, lon)
  const rows = parseCurrent(await getJson(`${BASE}/wetherlocal?lat=${lat}&lon=${lon}`))
  const lines = rows.map((r) => {
    const where = [r.stationName, r.provinceName].filter(Boolean).join(", ")
    const parts = [
      r.tempC !== null ? `${r.tempC} °C` : "temp n/a",
      r.weatherText || "weather n/a",
      `humidity ${r.humidityPct ?? "?"}%`,
      `rain ${r.rainfallMm ?? "?"} mm`,
      `wind ${r.wind || "n/a"}`,
    ]
    if (r.timeObservation) parts.push(`observation hour ${r.timeObservation}`)
    return `- ${where || "station"}: ${parts.join(", ")}`
  })
  return limitText(`NCHMF Vietnam — current weather\n${lines.join("\n")}`)
}

export async function hourlyForecast(lat: number, lon: number): Promise<string> {
  checkCoords(lat, lon)
  const { station, hourly } = parseForecast(await getJson(`${BASE}/forecast?lat=${lat}&lon=${lon}`))
  if (hourly.length === 0) throw new NchmfError("NCHMF forecast has no hourly steps for this location")
  const where = [station.name, station.province].filter(Boolean).join(", ") || "nearest station"
  const lines = hourly.map(
    (h) =>
      `- ${h.time}: ${h.tempC ?? "?"} °C, rain ${h.precipMm ?? "?"} mm (chance ${h.popPct ?? "?"}%), humidity ${h.humidityPct ?? "?"}%, wind ${h.speed ?? "?"} m/s` +
      (h.direction !== null ? ` at ${h.direction}°` : "") +
      `, ${h.weather || "n/a"}`
  )
  return limitText(`NCHMF Vietnam — hourly forecast for ${where} (${lat}, ${lon})\n${lines.join("\n")}`)
}

export async function dailyForecast(lat: number, lon: number, days = 5): Promise<string> {
  checkCoords(lat, lon)
  if (!Number.isInteger(days) || days < 1 || days > 10) throw new NchmfError("days must be an integer from 1 to 10")
  const { station, daily } = parseForecast(await getJson(`${BASE}/forecast?lat=${lat}&lon=${lon}`))
  const picked = daily.slice(0, days)
  if (picked.length === 0) throw new NchmfError("NCHMF forecast has no daily steps for this location")
  const where = [station.name, station.province].filter(Boolean).join(", ") || "nearest station"
  const lines = picked.map(
    (d) =>
      `- ${d.date}: min ${d.minC ?? "?"} °C, max ${d.maxC ?? "?"} °C, rain ${d.precipMm ?? "?"} mm (chance ${d.popPct ?? "?"}%), humidity ${d.humidityPct ?? "?"}%, wind ${d.speed ?? "?"} m/s` +
      (d.direction !== null ? ` at ${d.direction}°` : "") +
      `, ${d.weather || "n/a"}`
  )
  return limitText(`NCHMF Vietnam — daily forecast for ${where} (${lat}, ${lon}), ${picked.length} days\n${lines.join("\n")}`)
}
