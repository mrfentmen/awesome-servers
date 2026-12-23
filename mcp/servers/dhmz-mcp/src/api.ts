/**
 * DHMZ — Croatian Meteorological and Hydrological Service (Državni hidrometeorološki zavod).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources (official XML feeds):
 *  - Croatia observations: https://vrijeme.hr/hrvatska_n.xml
 *  - Europe observations:  https://vrijeme.hr/europa_n.xml
 *  - Adriatic sea temps:   https://vrijeme.hr/more_n.xml
 *  - Daily forecast:       https://prognoza.hr/prognoza_danas.xml
 */
const UA = "awesome-servers-mcp/1.0 (dhmz-mcp)"
const MAX_TEXT = 18000

export class DhmzError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/xml,text/xml,*/*" },
      signal: AbortSignal.timeout(25000),
    })
  } catch (e) {
    throw new DhmzError(`DHMZ request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new DhmzError(`DHMZ responded HTTP ${res.status}`)
  return res.text()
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

function numText(raw: string): number | null {
  if (!raw) return null
  const n = Number(raw.replace(",", "."))
  return Number.isFinite(n) ? n : null
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface PlaceObs {
  name: string
  lat: number | null
  lon: number | null
  tempC: number | null
  humidityPct: number | null
  pressureHpa: number | null
  pressureTendency: string
  windDir: string
  windSpeed: number | null
  weather: string
  weatherCode: string
}

export function parseObservationsXml(xml: string): { date: string; hour: string; places: PlaceObs[] } {
  if (!/<(?:Hrvatska|Europa)\b/.test(xml)) throw new DhmzError("DHMZ observations feed did not return XML")
  const head = xml.slice(0, xml.indexOf("<Grad"))
  const date = tag(head, "Datum")
  const hour = tag(head, "Termin")
  const places: PlaceObs[] = []
  for (const m of xml.matchAll(/<Grad\b[^>]*>([\s\S]*?)<\/Grad>/g)) {
    const body = m[1]
    const name = tag(body, "GradIme")
    if (!name) continue
    const data = body.match(/<Podatci\b[^>]*>([\s\S]*?)<\/Podatci>/)
    const p = data ? data[1] : ""
    places.push({
      name,
      lat: numText(tag(body, "Lat")),
      lon: numText(tag(body, "Lon")),
      tempC: numText(tag(p, "Temp")),
      humidityPct: numText(tag(p, "Vlaga")),
      pressureHpa: numText(tag(p, "Tlak")),
      pressureTendency: tag(p, "TlakTend"),
      windDir: tag(p, "VjetarSmjer"),
      windSpeed: numText(tag(p, "VjetarBrzina")),
      weather: tag(p, "Vrijeme"),
      weatherCode: tag(p, "VrijemeZnak"),
    })
  }
  if (places.length === 0) throw new DhmzError("DHMZ observations feed has no places")
  return { date, hour, places }
}

export interface SeaRow {
  station: string
  readings: { hour: string; tempC: number }[]
}

export function parseSeaXml(xml: string): { date: string; rows: SeaRow[] } {
  if (!/<Temperature_mora\b/.test(xml)) throw new DhmzError("DHMZ sea temperature feed did not return XML")
  const date = tag(xml, "Datum")
  let hours: string[] = []
  const rows: SeaRow[] = []
  for (const m of xml.matchAll(/<Podatci\b[^>]*>([\s\S]*?)<\/Podatci>/g)) {
    const body = m[1]
    const station = tag(body, "Postaja")
    const terms = [...body.matchAll(/<Termin\b[^>]*?(?:\/>|>([\s\S]*?)<\/Termin>)/g)].map((t) => decode((t[1] ?? "").replace(/<[^>]+>/g, "")))
    if (station.toLowerCase().startsWith("postaja") && hours.length === 0) {
      hours = terms.filter(Boolean)
      continue
    }
    if (!station) continue
    const readings: { hour: string; tempC: number }[] = []
    terms.forEach((t, i) => {
      const n = numText(t)
      if (n !== null) readings.push({ hour: hours[i] ?? "?", tempC: n })
    })
    rows.push({ station, readings })
  }
  if (rows.length === 0) throw new DhmzError("DHMZ sea temperature feed has no stations")
  return { date, rows }
}

export interface ForecastStation {
  name: string
  lat: number | null
  lon: number | null
  weatherCode: string
  minC: number | null
  maxC: number | null
  windCode: string
}

export interface ForecastText {
  name: string
  text: string
}

export function parseForecastXml(xml: string): {
  created: string
  stations: ForecastStation[]
  texts: ForecastText[]
} {
  if (!/<VW\b/.test(xml)) throw new DhmzError("DHMZ forecast feed did not return XML")
  const meta = xml.match(/<metadata\b[^>]*>([\s\S]*?)<\/metadata>/)
  const created = meta ? tag(meta[1], "creationtime") : ""
  const section = xml.match(/<section\b[^>]*name="All"[^>]*>([\s\S]*?)<\/section>/)
  if (!section) throw new DhmzError("DHMZ forecast feed has no forecast section")
  const sec = section[1]
  const stations: ForecastStation[] = []
  for (const m of sec.matchAll(/<station\b([^>]*)>([\s\S]*?)<\/station>/g)) {
    const name = attr(m[1], "name")
    if (!name) continue
    const params: Record<string, string> = {}
    for (const p of m[2].matchAll(/<param\b([^>]*)\/>/g)) {
      const key = attr(p[1], "name")
      if (key) params[key] = attr(p[1], "value")
    }
    stations.push({
      name,
      lat: numText(attr(m[1], "lat")),
      lon: numText(attr(m[1], "lon")),
      weatherCode: params.vrijeme ?? "",
      minC: numText(params.Tmn ?? ""),
      maxC: numText(params.Tmx ?? ""),
      windCode: params.wind ?? "",
    })
  }
  if (stations.length === 0) throw new DhmzError("DHMZ forecast feed has no stations")
  const texts: ForecastText[] = []
  for (const m of sec.matchAll(/<param\b([^>]*)\/>/g)) {
    const name = attr(m[1], "name")
    if (!name.endsWith("_text")) continue
    texts.push({ name, text: attr(m[1], "value") })
  }
  return { created, stations, texts }
}

function obsLine(o: PlaceObs): string {
  const where = o.lat !== null && o.lon !== null ? `${o.name} (${o.lat}, ${o.lon})` : o.name
  const parts = [
    o.tempC !== null ? `${o.tempC} °C` : "temp n/a",
    o.weather || "weather n/a",
    `humidity ${o.humidityPct ?? "?"}%`,
    `pressure ${o.pressureHpa ?? "?"} hPa${o.pressureTendency ? ` (${o.pressureTendency})` : ""}`,
    `wind ${[o.windDir, o.windSpeed ?? "?"].filter(Boolean).join(" ")} m/s`,
  ]
  return `- ${where}: ${parts.join(", ")}`
}

export async function countryObservations(place?: string): Promise<string> {
  const { date, hour, places } = parseObservationsXml(await fetchText("https://vrijeme.hr/hrvatska_n.xml"))
  const q = (place ?? "").trim().toLowerCase()
  const list = q ? places.filter((p) => p.name.toLowerCase().includes(q)) : places
  if (list.length === 0) throw new DhmzError(`No DHMZ Croatian station matches "${place}"`)
  return limitText(`DHMZ Croatia — current observations (${date || "?"} ${hour || "?"} h)\n${list.map(obsLine).join("\n")}`)
}

export async function europeObservations(place?: string): Promise<string> {
  const { date, hour, places } = parseObservationsXml(await fetchText("https://vrijeme.hr/europa_n.xml"))
  const q = (place ?? "").trim().toLowerCase()
  const list = q ? places.filter((p) => p.name.toLowerCase().includes(q)) : places
  if (list.length === 0) throw new DhmzError(`No DHMZ European city matches "${place}"`)
  return limitText(`DHMZ Croatia — European city observations (${date || "?"} ${hour || "?"} h)\n${list.map(obsLine).join("\n")}`)
}

export async function seaTemperatures(place?: string): Promise<string> {
  const { date, rows } = parseSeaXml(await fetchText("https://vrijeme.hr/more_n.xml"))
  const q = (place ?? "").trim().toLowerCase()
  const list = q ? rows.filter((r) => r.station.toLowerCase().includes(q)) : rows
  if (list.length === 0) throw new DhmzError(`No DHMZ sea station matches "${place}"`)
  const lines = list.map((r) => {
    const last = r.readings[r.readings.length - 1]
    return last ? `- ${r.station}: ${last.tempC} °C at ${last.hour} h` : `- ${r.station}: no reading`
  })
  const head = `DHMZ Croatia — Adriatic sea temperatures (${date || "?"}, showing ${list.length} of ${rows.length})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function dailyForecast(place?: string): Promise<string> {
  const { created, stations, texts } = parseForecastXml(await fetchText("https://prognoza.hr/prognoza_danas.xml"))
  const q = (place ?? "").trim().toLowerCase()
  const list = q ? stations.filter((s) => s.name.toLowerCase().includes(q)) : stations
  if (list.length === 0) throw new DhmzError(`No DHMZ forecast station matches "${place}"`)
  const lines = list.map((s) => {
    const where = s.lat !== null && s.lon !== null ? `${s.name} (${s.lat}, ${s.lon})` : s.name
    return `- ${where}: weather code ${s.weatherCode || "?"}, min ${s.minC ?? "?"} °C, max ${s.maxC ?? "?"} °C, wind code ${s.windCode || "?"}`
  })
  for (const t of texts) lines.push(`Text (${t.name}): ${t.text}`)
  return limitText(`DHMZ Croatia — daily forecast (created ${created || "?"})\n${lines.join("\n")}`)
}
