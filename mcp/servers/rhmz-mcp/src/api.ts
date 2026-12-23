/**
 * RHMZ — Republic Hydrometeorological Service of Serbia (РХМЗ Србије).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources (official Atom feeds):
 *  - Current station observations: https://hidmet.gov.rs/eng/osmotreni/index.xml
 *  - River level forecast: https://hidmet.gov.rs/latin/prognoza/prognoza_voda.xml
 */
const UA = "awesome-servers-mcp/1.0 (rhmz-mcp)"
const OBS_URL = "https://hidmet.gov.rs/eng/osmotreni/index.xml"
const WATER_URL = "https://hidmet.gov.rs/latin/prognoza/prognoza_voda.xml"
const MAX_TEXT = 18000

export class RhmzError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/xml,text/xml,*/*" },
      signal: AbortSignal.timeout(25000),
    })
  } catch (e) {
    throw new RhmzError(`RHMZ request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new RhmzError(`RHMZ responded HTTP ${res.status}`)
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

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function leadingNumber(raw: string): number | null {
  const m = raw.match(/^(-?\d+(?:\.\d+)?)/)
  return m ? Number(m[1]) : null
}

function parseFeed(block: string): { entries: string[] } {
  return { entries: [...block.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)].map((m) => m[1]) }
}

function requireAtom(xml: string, what: string): void {
  if (!/<feed\b/.test(xml)) throw new RhmzError(`RHMZ ${what} feed did not return Atom XML`)
}

export interface StationObs {
  name: string
  stationId: string
  tempC: number | null
  pressureHpa: number | null
  windDir: string
  windSpeed: string
  humidityPct: number | null
  weather: string
  weatherId: string
}

export function parseObs(xml: string): { title: string; updated: string; stations: StationObs[] } {
  requireAtom(xml, "observations")
  const head = xml.slice(0, xml.indexOf("<entry"))
  const stations: StationObs[] = []
  for (const entry of parseFeed(xml).entries) {
    const title = tag(entry, "title")
    const summary = tag(entry, "summary")
    const fields: Record<string, string> = {}
    for (const part of summary.split(";")) {
      const i = part.indexOf(":")
      if (i < 0) continue
      fields[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim()
    }
    const name = title.replace(/^\s*Station:\s*/i, "").replace(/[;\s]+$/, "").trim()
    if (!name) continue
    stations.push({
      name,
      stationId: fields["station id"] ?? "",
      tempC: leadingNumber(fields["temperature"] ?? ""),
      pressureHpa: leadingNumber(fields["pressure"] ?? ""),
      windDir: fields["wind direction"] ?? "",
      windSpeed: fields["wind speed"] ?? "",
      humidityPct: leadingNumber(fields["humidity"] ?? ""),
      weather: fields["weather description"] ?? "",
      weatherId: fields["weather description id"] ?? "",
    })
  }
  if (stations.length === 0) throw new RhmzError("RHMZ observations feed has no stations")
  return { title: tag(head, "title"), updated: tag(head, "updated"), stations }
}

export interface WaterForecast {
  river: string
  station: string
  current: string
  forecast: string[]
  regularDefence: string
  emergencyDefence: string
}

export function parseWater(xml: string): { title: string; updated: string; rows: WaterForecast[] } {
  requireAtom(xml, "river forecast")
  const head = xml.slice(0, xml.indexOf("<entry"))
  const rows: WaterForecast[] = []
  for (const entry of parseFeed(xml).entries) {
    const title = tag(entry, "title")
    const m = title.match(/Reka:\s*([^-]+?)\s*-\s*Hidrološka stanica:\s*(.+)$/i)
    const river = m ? m[1].trim() : title
    const station = m ? m[2].trim() : ""
    const summary = tag(entry, "summary")
    const parts = summary
      .split(";")
      .map((p) => p.trim())
      .filter(Boolean)
    let current = ""
    const forecast: string[] = []
    let regularDefence = ""
    let emergencyDefence = ""
    for (const part of parts) {
      const i = part.indexOf(":")
      const key = (i >= 0 ? part.slice(0, i) : part).trim().toLowerCase()
      const value = i >= 0 ? part.slice(i + 1).trim() : ""
      if (key.startsWith("vodostaj")) current = value
      else if (key.startsWith("redovna")) regularDefence = leadingNumber(value) !== null ? `${leadingNumber(value)} cm` : value
      else if (key.startsWith("vanredna")) emergencyDefence = leadingNumber(value) !== null ? `${leadingNumber(value)} cm` : value
      else if (key.startsWith("prognoza")) {
        if (value) forecast.push(value)
      } else if (/^\d{2}\.\d{2}\./.test(part)) forecast.push(part)
    }
    if (!current && forecast.length === 0 && !regularDefence) continue
    rows.push({ river, station, current, forecast, regularDefence, emergencyDefence })
  }
  if (rows.length === 0) throw new RhmzError("RHMZ river forecast feed has no entries")
  return { title: tag(head, "title"), updated: tag(head, "updated"), rows }
}

export async function currentObservations(station?: string): Promise<string> {
  const { title, updated, stations } = parseObs(await fetchText(OBS_URL))
  const q = (station ?? "").trim().toLowerCase()
  const list = q ? stations.filter((s) => s.name.toLowerCase().includes(q)) : stations
  if (list.length === 0) throw new RhmzError(`No RHMZ station matches "${station}"`)
  const lines = list.map((s) => {
    const temp = s.tempC !== null ? `${s.tempC} °C` : "temp n/a"
    const pressure = s.pressureHpa !== null ? `${s.pressureHpa} hPa` : "n/a"
    const humidity = s.humidityPct !== null ? `${s.humidityPct}%` : "n/a"
    const parts = [
      temp,
      `pressure ${pressure}`,
      `wind ${s.windDir || "?"} at ${s.windSpeed || "?"}`,
      `humidity ${humidity}`,
      `weather ${s.weather || "n/a"}`,
    ]
    return `- ${s.name}${s.stationId ? ` (${s.stationId})` : ""}: ${parts.join(", ")}`
  })
  const heading = [title, updated ? `updated ${updated}` : ""].filter(Boolean).join(" — ")
  return limitText(`RHMZ Serbia — current observations (${heading || "time unknown"})\n${lines.join("\n")}`)
}

export async function riverForecast(river?: string, station?: string): Promise<string> {
  const { title, updated, rows } = parseWater(await fetchText(WATER_URL))
  const rq = (river ?? "").trim().toLowerCase()
  const sq = (station ?? "").trim().toLowerCase()
  const list = rows.filter(
    (r) => (!rq || r.river.toLowerCase().includes(rq)) && (!sq || r.station.toLowerCase().includes(sq))
  )
  if (list.length === 0) throw new RhmzError(`No RHMZ river forecast matches${river ? ` river "${river}"` : ""}${station ? ` station "${station}"` : ""}`)
  const lines = list.map((r) => {
    const bits = [
      r.current ? `now ${r.current}` : "now n/a",
      r.forecast.length ? `forecast ${r.forecast.join(" | ")}` : "forecast n/a",
      r.regularDefence || r.emergencyDefence
        ? `defence levels ${r.regularDefence || "?"} / ${r.emergencyDefence || "?"}`
        : "",
    ].filter(Boolean)
    return `- ${r.river}${r.station ? ` / ${r.station}` : ""}: ${bits.join("; ")}`
  })
  const heading = [title, updated ? `updated ${updated}` : ""].filter(Boolean).join(" — ")
  const shown = `RHMZ Serbia — river level forecast (${heading || "time unknown"}, ${list.length} stations)\n${lines.join("\n")}`
  return limitText(shown)
}
