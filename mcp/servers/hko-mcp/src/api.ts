/**
 * HKO — Hong Kong Observatory open data API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources (https://data.weather.gov.hk/weatherAPI/doc/HKO_Open_Data_API_Documentation.pdf):
 *  - Weather API: https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=flw|fnd|rhrread|warnsum|warningInfo|swt&lang=en
 *  - Climate data: https://data.weather.gov.hk/weatherAPI/opendata/opendata.php?dataType=CLMTEMP|CLMMAXT|CLMMINT&rformat=json&station=HKO&year=2026
 */
const UA = "awesome-servers-mcp/1.0 (hko-mcp)"
const WEATHER = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php"
const OPENDATA = "https://data.weather.gov.hk/weatherAPI/opendata/opendata.php"
const MAX_TEXT = 18000

export class HkoError extends Error {}

type Json = Record<string, unknown>

async function fetchJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new HkoError(`HKO request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new HkoError(`HKO responded HTTP ${res.status}`)
  const body = await res.text()
  try {
    return JSON.parse(body)
  } catch {
    // HKO sends HTTP 200 with an HTML hint for invalid parameters.
    throw new HkoError("HKO returned an unexpected response (check station code, year and parameters)")
  }
}

function str(v: unknown): string {
  if (typeof v === "number") return String(v)
  return typeof v === "string" ? v.trim() : ""
}

function squash(s: string): string {
  return s.replace(/\s+/g, " ").trim()
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function flatten(v: unknown): string {
  if (v === null || v === undefined) return ""
  if (typeof v === "string") return squash(v)
  if (typeof v === "number" || typeof v === "boolean") return String(v)
  if (Array.isArray(v)) return v.map(flatten).filter(Boolean).join("; ")
  if (typeof v === "object") {
    return Object.entries(v as Json)
      .map(([k, x]) => {
        const f = flatten(x)
        return f ? `${k}: ${f}` : ""
      })
      .filter(Boolean)
      .join(", ")
  }
  return ""
}

async function weatherType(dataType: string): Promise<Json> {
  const payload = await fetchJson(`${WEATHER}?dataType=${dataType}&lang=en`)
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new HkoError(`HKO returned an unexpected response for ${dataType}`)
  }
  return payload as Json
}

export async function localForecast(): Promise<string> {
  const o = await weatherType("flw")
  const lines = [
    `HKO — local weather forecast (updated ${str(o.updateTime) || "?"})`,
    `- general situation: ${squash(str(o.generalSituation)) || "n/a"}`,
    `- forecast period: ${squash(str(o.forecastPeriod)) || "n/a"}`,
    `- forecast: ${squash(str(o.forecastDesc)) || "n/a"}`,
    `- outlook: ${squash(str(o.outlook)) || "n/a"}`,
  ]
  if (str(o.fireDangerWarning)) lines.push(`- fire danger warning: ${squash(str(o.fireDangerWarning))}`)
  if (str(o.tcInfo)) lines.push(`- tropical cyclone information: ${squash(str(o.tcInfo))}`)
  return limitText(lines.join("\n"))
}

export async function nineDayForecast(): Promise<string> {
  const o = await weatherType("fnd")
  const rows = Array.isArray(o.weatherForecast) ? (o.weatherForecast as Json[]) : []
  if (rows.length === 0) throw new HkoError("HKO returned no 9-day forecast rows")
  const parts = [`HKO — 9-day weather forecast (updated ${str(o.updateTime) || "?"})`]
  if (str(o.generalSituation)) parts.push(`- general situation: ${squash(str(o.generalSituation))}`)
  for (const r of rows) {
    const max = r.forecastMaxtemp as Json | undefined
    const min = r.forecastMintemp as Json | undefined
    const maxRh = r.forecastMaxrh as Json | undefined
    const minRh = r.forecastMinrh as Json | undefined
    const date = str(r.forecastDate)
    const iso = /^\d{8}$/.test(date) ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}` : date || "date n/a"
    parts.push(
      `- ${iso} (${str(r.week) || "?"}): ${squash(str(r.forecastWeather)) || "n/a"}, ` +
        `${str(min?.value) || "?"}–${str(max?.value) || "?"} ${str(max?.unit) || "C"}, ` +
        `humidity ${str(minRh?.value) || "?"}–${str(maxRh?.value) || "?"} ${str(maxRh?.unit) || "percent"}, ` +
        `wind ${squash(str(r.forecastWind)) || "n/a"}${str(r.PSR) ? `, PSR ${str(r.PSR)}` : ""}`
    )
  }
  if (o.seaTemp && typeof o.seaTemp === "object") parts.push(`- sea temperature: ${flatten(o.seaTemp)}`)
  if (o.soilTemp && typeof o.soilTemp === "object") parts.push(`- soil temperature: ${flatten(o.soilTemp)}`)
  return limitText(parts.join("\n"))
}

export async function currentWeather(): Promise<string> {
  const o = await weatherType("rhrread")
  const parts = [`HKO — current weather report (updated ${str(o.updateTime) || "?"})`]
  const temp = (o.temperature ?? {}) as Json
  const temps = Array.isArray(temp.data) ? (temp.data as Json[]) : []
  if (temps.length) {
    parts.push("- temperature:")
    for (const t of temps) parts.push(`  - ${str(t.place)}: ${str(t.value)} ${str(t.unit) || "C"}`)
  }
  const hum = (o.humidity ?? {}) as Json
  const hums = Array.isArray(hum.data) ? (hum.data as Json[]) : []
  if (hums.length) {
    parts.push("- humidity:")
    for (const h of hums) parts.push(`  - ${str(h.place)}: ${str(h.value)} ${str(h.unit) || "percent"}`)
  }
  const rain = (o.rainfall ?? {}) as Json
  const rains = Array.isArray(rain.data) ? (rain.data as Json[]) : []
  if (rains.length) {
    parts.push("- rainfall (max since midnight):")
    for (const r of rains) parts.push(`  - ${str(r.place)}: ${str(r.max)} ${str(r.unit) || "mm"}`)
  }
  if (str(o.uvindex)) parts.push(`- UV index: ${squash(str(o.uvindex))}`)
  if (str(o.warningMessage)) parts.push(`- warning message: ${squash(str(o.warningMessage))}`)
  if (str(o.mintempFrom00To09)) parts.push(`- min temperature 00:00–09:00: ${squash(str(o.mintempFrom00To09))}`)
  if (str(o.rainfallFrom00To12)) parts.push(`- rainfall 00:00–12:00: ${squash(str(o.rainfallFrom00To12))}`)
  if (str(o.rainfallLastMonth)) parts.push(`- rainfall last month: ${squash(str(o.rainfallLastMonth))}`)
  if (str(o.rainfallJanuaryToLastMonth)) parts.push(`- rainfall January to last month: ${squash(str(o.rainfallJanuaryToLastMonth))}`)
  if (str(o.tcmessage)) parts.push(`- tropical cyclone message: ${squash(str(o.tcmessage))}`)
  if (str(o.iconUpdateTime)) parts.push(`- icon updated: ${str(o.iconUpdateTime)}`)
  return limitText(parts.join("\n"))
}

function warningLine(key: string, raw: unknown): string {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return `- ${key}: ${flatten(raw) || "n/a"}`
  const o = raw as Json
  const head = [str(o.name), str(o.code) || key].filter(Boolean).join(" ")
  const meta = (["actionCode", "issueTime", "updateTime", "expireTime"] as const)
    .map((k) => (str(o[k]) ? `${k} ${str(o[k])}` : ""))
    .filter(Boolean)
  const rest = Object.entries(o)
    .filter(([k]) => !["name", "code", "actionCode", "issueTime", "updateTime", "expireTime"].includes(k))
    .map(([k, v]) => {
      const f = flatten(v)
      return f ? `${k}: ${f}` : ""
    })
    .filter(Boolean)
  return `- ${head || key}${meta.length ? ` (${meta.join(", ")})` : ""}${rest.length ? ` — ${rest.join("; ")}` : ""}`
}

export async function activeWarnings(): Promise<string> {
  const o = await weatherType("warnsum")
  const entries = Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== "" && !(typeof v === "object" && !Array.isArray(v) && Object.keys(v as Json).length === 0))
  if (entries.length === 0) return "HKO — active warnings: none"
  return limitText(`HKO — active warnings (${entries.length})\n${entries.map(([k, v]) => warningLine(k, v)).join("\n")}`)
}

export async function warningDetails(): Promise<string> {
  const o = await weatherType("warningInfo")
  const entries = Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== "" && !(typeof v === "object" && !Array.isArray(v) && Object.keys(v as Json).length === 0))
  if (entries.length === 0) return "HKO — warning details: none (no active warnings)"
  return limitText(`HKO — warning details (${entries.length})\n${entries.map(([k, v]) => warningLine(k, v)).join("\n")}`)
}

export async function specialWeatherTips(): Promise<string> {
  const o = await weatherType("swt")
  const rows = Array.isArray(o.swt) ? (o.swt as unknown[]) : []
  if (rows.length === 0) return "HKO — special weather tips: none"
  const lines = rows.map((item) => `- ${flatten(item) || "tip"}`)
  return limitText(`HKO — special weather tips (${rows.length})\n${lines.join("\n")}`)
}

const CLIMATE: Record<string, { type: string; label: string }> = {
  mean: { type: "CLMTEMP", label: "daily mean temperature" },
  max: { type: "CLMMAXT", label: "daily maximum temperature" },
  min: { type: "CLMMINT", label: "daily minimum temperature" },
}

export async function dailyClimate(kind: "mean" | "max" | "min", station = "HKO", year: number, month?: number): Promise<string> {
  const spec = CLIMATE[kind]
  const code = station.trim().toUpperCase()
  if (!/^[A-Z0-9]{2,10}$/.test(code)) throw new HkoError("station must be an HKO station code such as HKO or KP")
  if (!Number.isInteger(year) || year < 1884 || year > 2100) throw new HkoError("year must be an integer from 1884 to 2100")
  if (month !== undefined && (!Number.isInteger(month) || month < 1 || month > 12)) {
    throw new HkoError("month must be an integer from 1 to 12")
  }
  const payload = await fetchJson(`${OPENDATA}?dataType=${spec.type}&rformat=json&station=${encodeURIComponent(code)}&year=${year}`)
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new HkoError(`HKO returned an unexpected response for ${spec.type}`)
  }
  const o = payload as Json
  const rows = Array.isArray(o.data) ? (o.data as unknown[][]) : []
  const filtered = month === undefined ? rows : rows.filter((r) => Number(str(r[1])) === month)
  if (filtered.length === 0) {
    throw new HkoError(
      `HKO has no ${spec.label} records for station ${code} in ${year}${month !== undefined ? `-${String(month).padStart(2, "0")}` : ""}`
    )
  }
  const types = Array.isArray(o.type) ? (o.type as unknown[]).map(str) : []
  const title = types.find((t) => /[A-Za-z]/.test(t) && !/[\u4e00-\u9fff]/.test(t)) || types[0] || spec.label
  const picked = filtered.slice(0, 400)
  const lines = picked.map((r) => {
    const y = str(r[0])
    const m = str(r[1]).padStart(2, "0")
    const d = str(r[2]).padStart(2, "0")
    const value = str(r[3])
    const flag = str(r[4])
    return `- ${y}-${m}-${d}: ${value || "n/a"} °C${flag ? ` [${flag}]` : ""}`
  })
  return limitText(
    `HKO — ${title} (station ${code}, ${year}${month !== undefined ? `-${String(month).padStart(2, "0")}` : ""}) — ${filtered.length} records\n${lines.join("\n")}`
  )
}
