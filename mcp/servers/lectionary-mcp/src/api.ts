/**
 * Lectio API — Revised Common Lectionary, Episcopal, Roman Catholic and Book of
 * Common Prayer Daily Office readings. Keyless: no signup, no API key, no env vars.
 *
 * Source: https://lectio-api.org
 */
const BASE = "https://lectio-api.org/api/v1"
const SOURCE = "Lectio API"

export const TRADITIONS = ["rcl", "episcopal", "rc", "bcp"] as const

export class LectionaryError extends Error {}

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

const TYPE_LABELS: Record<string, string> = {
  first: "First Reading",
  second: "Second Reading",
  third: "Third Reading",
  psalm: "Psalm",
  gospel: "Gospel",
  old_testament: "Old Testament",
  new_testament: "New Testament",
  morning_psalm: "Morning Psalm",
  evening_psalm: "Evening Psalm",
  epistle: "Epistle",
}
const TRADITION_LABELS: Record<string, string> = {
  rcl: "Revised Common Lectionary",
  episcopal: "Episcopal Church Lectionary",
  rc: "Roman Catholic",
  bcp: "BCP Daily Office",
  "bcp-daily-office": "BCP Daily Office",
}

function typeLabel(type: unknown): string {
  const key = String(type ?? "").trim().toLowerCase()
  if (TYPE_LABELS[key]) return TYPE_LABELS[key]
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Reading"
}

function traditionLabel(id: unknown): string {
  const key = String(id ?? "").trim().toLowerCase()
  return TRADITION_LABELS[key] ?? key.toUpperCase()
}

function clean(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
}

function list(values: unknown): any[] {
  return Array.isArray(values) ? values : []
}

function localToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function validateDate(date?: string): string | undefined {
  if (date === undefined || date === null || String(date).trim() === "") return undefined
  const value = String(date).trim()
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) throw new LectionaryError("date must be YYYY-MM-DD")
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const check = new Date(Date.UTC(y, mo - 1, d))
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new LectionaryError("date is not a real calendar day")
  }
  if (y < 1900 || y > 2100) throw new LectionaryError("date must be between 1900 and 2100")
  return value
}

function validateTradition(tradition?: string): string {
  const id = (tradition ?? "rcl").trim().toLowerCase()
  if (!(TRADITIONS as readonly string[]).includes(id)) {
    throw new LectionaryError(`unknown tradition "${tradition}". Use one of: ${TRADITIONS.join(", ")}`)
  }
  return id
}

function prettyDate(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m) return date
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(Date.UTC(y, mo - 1, d))
  return `${WEEKDAYS[dt.getUTCDay()]}, ${d} ${MONTHS[mo - 1]} ${y}`
}

async function getJson(path: string): Promise<Record<string, any>> {
  const key = `get|${path}`
  const hit = cache.get(key)
  if (hit) return hit as Record<string, any>
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(BASE + path, {
      signal: ctrl.signal,
      headers: { "user-agent": "lectionary-mcp", accept: "application/json" },
    })
    if (!res.ok) {
      let detail = ""
      try {
        const body = (await res.json()) as { error?: string; message?: string }
        const msg = body?.error ?? body?.message
        if (msg) detail = `: ${String(msg)}`
      } catch {
        // non-JSON error body: keep status only
      }
      throw new LectionaryError(`${SOURCE} responded HTTP ${res.status}${detail}`)
    }
    const data = (await res.json()) as Record<string, any>
    cache.set(key, data)
    return data
  } catch (e) {
    if (e instanceof LectionaryError) throw e
    if ((e as Error).name === "AbortError") throw new LectionaryError(`${SOURCE} request timed out`)
    throw new LectionaryError(`${SOURCE} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function readingLine(reading: Record<string, any>): string {
  const citation = clean(reading.citation) || "(no citation)"
  const alt = reading.isAlternative ? " (alternative)" : ""
  return `- ${typeLabel(reading.type)}: ${citation}${alt}`
}

function formatSet(data: Record<string, any>, fallbackTradition?: string): string[] {
  const lines: string[] = []
  const headerBits: string[] = []
  if (clean(data.season)) headerBits.push(clean(data.season))
  if (clean(data.year)) headerBits.push(`Year ${clean(data.year)}`)
  if (clean(data.liturgicalColor)) headerBits.push(clean(data.liturgicalColor))
  const traditionId = clean(data.traditionId) || fallbackTradition || ""
  if (traditionId) headerBits.push(traditionLabel(traditionId))
  const date = clean(data.date)
  const titleBits = [date ? prettyDate(date) : "", clean(data.dayName)].filter(Boolean)
  if (titleBits.length) lines.push(titleBits.join(" — "))
  if (headerBits.length) lines.push(headerBits.join(" · "))
  const readings = list(data.readings)
  if (readings.length) {
    lines.push("")
    for (const r of readings) lines.push(readingLine(r))
  }
  return lines
}

function formatOffice(readings: unknown): string {
  const rows = list(readings)
  const morning = rows.filter((r) => clean(r.office).toLowerCase() === "morning")
  const evening = rows.filter((r) => clean(r.office).toLowerCase() === "evening")
  const other = rows.filter((r) => !["morning", "evening"].includes(clean(r.office).toLowerCase()))
  const lines: string[] = []
  const sections: Array<[string, any[]]> = [
    ["Morning Prayer", morning],
    ["Evening Prayer", evening],
  ]
  for (const [label, items] of sections) {
    if (!items.length) continue
    lines.push("", `${label}:`)
    for (const r of items) lines.push(readingLine(r))
  }
  if (other.length) {
    lines.push("", "Other:")
    for (const r of other) lines.push(readingLine(r))
  }
  return lines.join("\n")
}

export async function todayReadings(opts: { tradition?: string; tz?: string }): Promise<string> {
  const tradition = validateTradition(opts.tradition)
  const tz = opts.tz ? clean(opts.tz) : ""
  if (tz && !/^[A-Za-z0-9_+\-/]{2,64}$/.test(tz)) {
    throw new LectionaryError("tz must be an IANA time zone name such as America/New_York")
  }
  const data = await getJson(`/readings/today?tradition=${tradition}${tz ? `&tz=${encodeURIComponent(tz)}` : ""}`)
  const lines: string[] = [
    `Today's lectionary — ${prettyDate(clean(data.date))} · ${traditionLabel(data.tradition ?? tradition)}${clean(data.timeZone) ? ` (${clean(data.timeZone)})` : ""}`,
  ]
  if (clean(data.dayOfWeek)) lines.push(clean(data.dayOfWeek))
  if (data.data && typeof data.data === "object") {
    lines.push(...formatSet(data.data as Record<string, any>, tradition))
  } else {
    lines.push("No Sunday readings are listed for today; the Daily Office is below.")
  }
  const office = data.dailyOffice as Record<string, any> | undefined
  const officeRows = [...list(office?.morning), ...list(office?.evening)]
  if (officeRows.length) {
    lines.push("", "Daily Office (Book of Common Prayer):")
    lines.push(formatOffice(officeRows).replace(/^\n+/, ""))
  }
  return lines.join("\n").trim()
}

export async function readingsForDate(opts: { date: string; tradition?: string }): Promise<string> {
  const date = validateDate(opts.date)
  if (!date) throw new LectionaryError("date is required (YYYY-MM-DD)")
  const tradition = validateTradition(opts.tradition)
  const body = await getJson(`/readings?date=${date}&tradition=${tradition}`)
  const data = body.data as Record<string, any> | null
  if (!data || !list(data.readings).length) {
    return `No readings are listed for ${date} in ${traditionLabel(tradition)} (${tradition}). Try another date or tradition.`
  }
  const lines = [`Readings — ${traditionLabel(tradition)}`, "", ...formatSet(data, tradition)]
  return lines.join("\n").trim()
}

export async function dailyOffice(opts: { date?: string }): Promise<string> {
  const date = validateDate(opts.date)
  const path = `/readings/daily-office${date ? `?date=${date}` : ""}`
  const body = await getJson(path)
  const data = body.data as Record<string, any> | undefined
  const readings = list(data?.readings)
  if (!data || !readings.length) {
    return `No Daily Office readings are listed for ${date ?? localToday()}.`
  }
  const dateLine = data.date ? prettyDate(clean(data.date)) : date ?? localToday()
  const bits = [clean(data.season), clean(data.liturgicalColor)].filter(Boolean)
  const lines = [
    `Daily Office (Book of Common Prayer) — ${dateLine}${bits.length ? ` · ${bits.join(" · ")}` : ""}`,
    formatOffice(readings).replace(/^\n+/, ""),
  ]
  return lines.join("\n").trim()
}

export async function listTraditions(): Promise<string> {
  const body = await getJson("/traditions")
  const rows = list(body.data)
  if (!rows.length) return "Lectio API lists no traditions."
  const lines = [`Lectionary traditions — ${rows.length}`, ""]
  for (const t of rows) {
    const id = clean(t.id)
    const name = clean(t.name)
    const desc = clean(t.description)
    lines.push(`- ${id}: ${name}${desc ? ` — ${desc}` : ""}`)
  }
  return lines.join("\n")
}

export async function churchCalendar(opts: { year?: number }): Promise<string> {
  if (opts.year !== undefined) {
    const year = opts.year
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      throw new LectionaryError("year must be an integer between 1900 and 2100")
    }
    const body = await getJson(`/calendar/${year}/seasons`)
    const seasons = list(body.data)
    if (!seasons.length) return `No liturgical seasons are listed for ${year}.`
    const lines = [`Liturgical calendar — ${year} (RCL seasons, ${seasons.length})`, ""]
    for (const s of seasons) {
      const bits = [clean(s.startDate), clean(s.endDate)].filter(Boolean).join(" to ")
      const color = clean(s.color)
      lines.push(`- ${clean(s.name)}${bits ? ` (${bits})` : ""}${color ? ` · ${color}` : ""}`)
    }
    return lines.join("\n")
  }
  const body = await getJson("/calendar/current")
  const data = (body.data ?? {}) as Record<string, any>
  const season = (data.currentSeason ?? {}) as Record<string, any>
  const lines = [
    `Liturgical calendar — current (RCL)`,
    `Today: ${clean(data.today) || localToday()}${clean(data.currentYear) ? ` · year ${clean(data.currentYear)}` : ""}`,
  ]
  if (season.name) {
    lines.push(
      `Season: ${clean(season.name)}${season.startDate && season.endDate ? ` (${clean(season.startDate)} to ${clean(season.endDate)})` : ""}${season.color ? ` · ${clean(season.color)}` : ""}`
    )
  }
  const upcoming = list(data.upcomingSpecialDays)
  if (upcoming.length) {
    lines.push("", "Upcoming special days:")
    for (const d of upcoming) {
      lines.push(`- ${clean(d.date)}: ${clean(d.name) ?? clean(d.title) ?? ""}`)
    }
  }
  return lines.join("\n").trim()
}

export async function searchReadings(opts: { query: string; tradition?: string; limit?: number }): Promise<string> {
  const q = clean(opts.query)
  if (q.length < 2) throw new LectionaryError("query must be at least 2 characters")
  let tradition: string | undefined
  if (opts.tradition !== undefined) tradition = validateTradition(opts.tradition)
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
    throw new LectionaryError("limit must be between 1 and 25")
  }
  const body = await getJson(
    `/readings/search?q=${encodeURIComponent(q)}&limit=${limit}${tradition ? `&tradition=${tradition}` : ""}`
  )
  const rows = list(body.data)
  const total = body.pagination?.total
  if (!rows.length) return `No lectionary readings match "${q}"${tradition ? ` in ${traditionLabel(tradition)}` : ""}.`
  const lines = [`Readings matching "${q}" — showing ${rows.length} of ${total ?? rows.length}`, ""]
  for (const r of rows) {
    const date = clean(r.date)
    const day = clean(r.dayName)
    const bits = [
      date ? prettyDate(date) : "",
      day,
      traditionLabel(r.traditionId),
      `${typeLabel(r.type)}: ${clean(r.citation)}`,
      clean(r.season),
    ].filter(Boolean)
    lines.push(`- ${bits.join(" · ")}`)
  }
  return lines.join("\n")
}
