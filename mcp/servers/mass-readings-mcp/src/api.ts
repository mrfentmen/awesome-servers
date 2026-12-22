/**
 * The Daily Missal — free Catholic liturgical calendar and Mass readings JSON API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Source: https://thedailymissal.com/developers
 * Fair use: each address may make up to 600 requests per ten minutes. A day's data
 * never changes, so responses are cached in memory for the session.
 */
const BASE = "https://thedailymissal.com"
const SOURCE = "The Daily Missal"

export const CALENDARS: Record<string, string> = {
  general: "General Roman Calendar",
  us: "United States",
  england: "England",
  wales: "Wales",
  scotland: "Scotland",
  ireland: "Ireland",
  australia: "Australia",
  philippines: "Philippines",
}

export class MassReadingsError extends Error {}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

function localToday(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function validateDate(date?: string): string {
  const value = (date ?? "").trim() || localToday()
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) throw new MassReadingsError("date must be YYYY-MM-DD")
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const check = new Date(Date.UTC(y, mo - 1, d))
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== mo - 1 ||
    check.getUTCDate() !== d ||
    y < 1900 ||
    y > 2100
  ) {
    throw new MassReadingsError("date must be a real calendar day between 1900 and 2100")
  }
  return value
}

function validateCalendar(calendar?: string): string {
  const id = (calendar ?? "general").trim().toLowerCase()
  if (!(id in CALENDARS)) {
    throw new MassReadingsError(
      `unknown calendar "${calendar}". Use one of: ${Object.keys(CALENDARS).join(", ")}`
    )
  }
  return id
}

function prettyDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return `${WEEKDAYS[dt.getUTCDay()]}, ${d} ${MONTHS[m - 1]} ${y}`
}

function icsDate(yyyymmdd: string): string {
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`
}

async function request(url: string, timeoutMs = 25000): Promise<Response> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "user-agent": "mass-readings-mcp", accept: "application/json, text/calendar;q=0.9, */*;q=0.5" },
    })
    if (!res.ok) {
      let detail = ""
      try {
        const body = (await res.json()) as { error?: string }
        if (body?.error) detail = `: ${body.error}`
      } catch {
        // non-JSON error body: keep status only
      }
      throw new MassReadingsError(`${SOURCE} responded HTTP ${res.status}${detail}`)
    }
    return res
  } catch (e) {
    if (e instanceof MassReadingsError) throw e
    if ((e as Error).name === "AbortError") throw new MassReadingsError(`${SOURCE} request timed out`)
    throw new MassReadingsError(`${SOURCE} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function getJson(path: string): Promise<Record<string, any>> {
  const res = await request(BASE + path)
  const body = await res.text()
  try {
    return JSON.parse(body) as Record<string, any>
  } catch {
    throw new MassReadingsError(`${SOURCE} returned malformed JSON`)
  }
}

async function getText(url: string): Promise<string> {
  const res = await request(url)
  return (await res.text()).trim()
}

async function dayData(date: string, calendar: string, withText: boolean): Promise<Record<string, any>> {
  const key = `day|${date}|${calendar}|${withText ? 1 : 0}`
  const hit = cache.get(key)
  if (hit) return hit as Record<string, any>
  const path = `/api/v1/day/${date}.json?cal=${encodeURIComponent(calendar)}${withText ? "&text=1" : ""}`
  const data = await getJson(path)
  if (!data?.ordinaryForm) throw new MassReadingsError(`${SOURCE} returned unexpected data for ${date}`)
  cache.set(key, data)
  return data
}

function list(values: unknown): any[] {
  return Array.isArray(values) ? values : []
}

function clean(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
}

function colorsText(celebration: Record<string, any> | undefined): string {
  const colors = list(celebration?.colors).map(clean).filter(Boolean)
  return colors.length ? colors.join(", ") : "unspecified"
}

function readingLines(reading: Record<string, any>, includeText: boolean): string[] {
  const label = clean(reading.label) || clean(reading.kind) || "Reading"
  const citation = clean(reading.citation)
  const lines = [`${label}${citation ? ` — ${citation}` : ""}`]
  const alternatives = list(reading.alternatives).map(clean).filter(Boolean)
  if (alternatives.length) lines.push(`  Alternative: ${alternatives.join("; ")}`)
  if (includeText) {
    const groups = list(reading.text)
    for (const group of groups) {
      const parts = list(group)
        .map((v: Record<string, any>) => {
          const ref = clean(v?.ref)
          const text = clean(v?.text)
          if (!text) return ""
          return ref ? `${ref} ${text}` : text
        })
        .filter(Boolean)
    if (!parts.length) continue
      lines.push("")
      for (const part of parts) lines.push(part)
      lines.push("")
    }
  }
  return lines
}

function celebrationLine(celebration: Record<string, any> | undefined): string {
  const name = clean(celebration?.name) || "Unknown celebration"
  const rank = clean(celebration?.rank)
  const bits = [rank, colorsText(celebration)].filter(Boolean)
  const holy = celebration?.holyDayOfObligation ? " · holy day of obligation" : ""
  return `Celebration: ${name}${bits.length ? ` [${bits.join(" · ")}]` : ""}${holy}`
}

function seasonLine(of: Record<string, any>): string {
  const bits: string[] = []
  if (clean(of.season)) bits.push(`Season: ${clean(of.season)}`)
  if (clean(of.sundayCycle)) bits.push(`Sunday cycle ${clean(of.sundayCycle)}`)
  if (of.weekdayCycle !== undefined && of.weekdayCycle !== null) bits.push(`Weekday cycle ${of.weekdayCycle}`)
  if (of.psalterWeek !== undefined && of.psalterWeek !== null) bits.push(`Psalter week ${of.psalterWeek}`)
  return bits.join(" · ")
}

export async function massReadings(opts: { date?: string; calendar?: string; includeText?: boolean }): Promise<string> {
  const date = validateDate(opts.date)
  const calendar = validateCalendar(opts.calendar)
  const includeText = opts.includeText !== false
  const data = await dayData(date, calendar, includeText)
  const of = data.ordinaryForm as Record<string, any>
  const lines: string[] = [
    `Mass readings — ${prettyDate(date)} · ${CALENDARS[calendar]}`,
    celebrationLine(of.celebration),
    seasonLine(of),
  ]
  const memorials = list(of.optionalMemorials).map((m) => clean(m?.name)).filter(Boolean)
  if (memorials.length) lines.push(`Optional memorials: ${memorials.join("; ")}`)
  if (includeText && clean(of.translation)) lines.push(`Scripture text: ${clean(of.translation)}`)
  if (clean(of.officialReadings)) lines.push(`Official readings: ${clean(of.officialReadings)}`)
  lines.push("")

  const readings = list(of.readings)
  if (!readings.length) {
    lines.push("No readings are listed for this day.")
    return lines.join("\n")
  }
  for (const reading of readings) {
    lines.push(...readingLines(reading, includeText))
    lines.push("")
  }
  return lines.join("\n").trim()
}

export async function liturgicalDay(opts: { date?: string; calendar?: string }): Promise<string> {
  const date = validateDate(opts.date)
  const calendar = validateCalendar(opts.calendar)
  const data = await dayData(date, calendar, false)
  const of = data.ordinaryForm as Record<string, any>
  const lines: string[] = [
    `Liturgical day — ${prettyDate(date)} · ${CALENDARS[calendar]}`,
    celebrationLine(of.celebration),
    seasonLine(of),
  ]
  const rank = clean(of.celebration?.rank)
  if (rank) lines.push(`Rank: ${rank}`)
  if (of.readingsSource) lines.push(`Readings source: ${clean(of.readingsSource)}`)
  const readings = list(of.readings).map((r) => `${clean(r.label) || clean(r.kind)}: ${clean(r.citation)}`)
  if (readings.length) {
    lines.push("", "Readings:")
    for (const r of readings) lines.push(`- ${r}`)
  }
  const memorials = list(of.optionalMemorials).map((m) => clean(m?.name)).filter(Boolean)
  if (memorials.length) {
    lines.push("", "Optional memorials:")
    for (const m of memorials) lines.push(`- ${m}`)
  }
  const old = data.missal1962 as Record<string, any> | undefined
  if (old?.celebration) {
    const title = clean(old.celebration.title) || clean(old.celebration.name) || "Unknown"
    const cls = old.celebration.class !== undefined ? ` · class ${old.celebration.class}` : ""
    lines.push("", `1962 Missal: ${title}${cls} · ${colorsText(old.celebration)}`)
  }
  if (clean(of.officialReadings)) lines.push("", `Official readings: ${clean(of.officialReadings)}`)
  return lines.join("\n").trim()
}

function extraText(value: unknown): string {
  if (typeof value === "string") return clean(value)
  if (value && typeof value === "object") {
    const o = value as Record<string, any>
    return clean(o.title ?? o.name ?? o.label ?? o.text ?? "")
  }
  return clean(value)
}

export async function traditionalMass(opts: { date?: string; includeLatin?: boolean }): Promise<string> {
  const date = validateDate(opts.date)
  const includeLatin = opts.includeLatin === true
  const data = await dayData(date, "general", true)
  const old = data.missal1962 as Record<string, any> | undefined
  if (!old?.celebration) throw new MassReadingsError(`No 1962 Missal data for ${date}`)
  const lines: string[] = [
    `Traditional Latin Mass (1962 Missal) — ${prettyDate(date)}`,
    `Celebration: ${clean(old.celebration.title) || clean(old.celebration.name) || "Unknown"}` +
      (old.celebration.class !== undefined ? ` · class ${old.celebration.class}` : "") +
      ` · ${colorsText(old.celebration)}`,
  ]
  const commemorations = list(old.commemorations).map(extraText).filter(Boolean)
  if (commemorations.length) lines.push(`Commemorations: ${commemorations.join("; ")}`)
  const masses = list(old.masses)
  if (!masses.length) {
    lines.push("", "No Mass propers are listed for this day.")
    return lines.join("\n")
  }
  for (const mass of masses) {
    const title = clean(mass?.title) || "Mass"
    const latinTitle = clean(mass?.titleLatin)
    lines.push("", `${title}${latinTitle ? ` (${latinTitle})` : ""}`)
    for (const section of list(mass?.sections)) {
      const label = clean(section?.label) || clean(section?.id) || "Section"
      lines.push("", `[${label}]`)
      const english = clean(section?.english)
      if (english) lines.push(english)
      if (includeLatin) {
        const latin = clean(section?.latin)
        if (latin) lines.push(`Latin: ${latin}`)
      }
    }
  }
  return lines.join("\n").trim()
}

function unfoldIcs(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "").split("\n")
}

export async function holyDays(opts: { calendar?: string; year?: number }): Promise<string> {
  const calendar = validateCalendar(opts.calendar)
  const year = opts.year ?? new Date().getFullYear()
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new MassReadingsError("year must be an integer between 1900 and 2100")
  }
  const url = `${BASE}/api/v1/ical/${encodeURIComponent(calendar)}-feasts.ics`
  const key = `ics|${calendar}`
  let text = cache.get(key) as string | undefined
  if (!text) {
    text = await getText(url)
    cache.set(key, text)
  }
  const events: Array<{ date: string; summary: string; description: string }> = []
  let current: { date?: string; summary?: string; description?: string } | null = null
  for (const line of unfoldIcs(text)) {
    if (line === "BEGIN:VEVENT") current = {}
    else if (line === "END:VEVENT") {
      if (current?.date && current?.summary) {
        events.push({
          date: icsDate(current.date),
          summary: current.summary,
          description: current.description ?? "",
        })
      }
      current = null
    } else if (current) {
      if (line.startsWith("DTSTART")) {
        const m = /(\d{8})/.exec(line)
        if (m) current.date = m[1]
      } else if (line.startsWith("SUMMARY:")) current.summary = line.slice(8).replace(/\\,/g, ",").trim()
      else if (line.startsWith("DESCRIPTION:")) current.description = line.slice(12).replace(/\\n/g, " · ").replace(/\\,/g, ",").trim()
    }
  }
  const inYear = events.filter((e) => e.date.startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date))
  if (!inYear.length) {
    return `No feasts or holy days of obligation found for ${year} in ${CALENDARS[calendar]}. The feed covers last year, this year and next year.`
  }
  const lines = [
    `Feasts and holy days of obligation — ${year} · ${CALENDARS[calendar]} (${inYear.length})`,
    "",
  ]
  for (const e of inYear) {
    const weekday = prettyDate(e.date).split(",")[0]
    lines.push(`${e.date} · ${weekday} — ${e.summary}${e.description ? ` (${e.description})` : ""}`)
  }
  return lines.join("\n")
}

export function listCalendars(): string {
  return [
    `Calendars on The Daily Missal — ${Object.keys(CALENDARS).length}`,
    "",
    ...Object.entries(CALENDARS).map(([id, label], i) => `${i + 1}. ${id} — ${label}`),
  ].join("\n")
}
