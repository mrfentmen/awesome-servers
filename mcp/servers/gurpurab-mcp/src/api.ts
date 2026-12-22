/**
 * Gurpurab API — Nanakshahi calendar dates, Gurpurabs and Sikh historical days.
 * Keyless: https://api.gurpurab.com (no API key, no signup).
 */
const API = "https://api.gurpurab.com"

export class GurpurabError extends Error {}

type Json = Record<string, unknown>

export const HOLIDAY_TYPES = [
  "historical",
  "sangrand",
  "puranmashi",
  "massia",
  "gurpurab_prakash",
  "gurpurab_gurgaddi",
  "gurpurab_joti_jot",
  "gurpurab_lunar",
] as const

function asRecord(value: unknown): Json {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

async function getJson(path: string, params?: Record<string, string | undefined>): Promise<Json> {
  const url = new URL(API + path)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, value)
    }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url.toString(), {
      signal: ctrl.signal,
      headers: { "user-agent": "gurpurab-mcp", accept: "application/json" },
    })
    let body: unknown = null
    try {
      body = await res.json()
    } catch {
      body = null
    }
    if (!res.ok) {
      const rec = asRecord(body)
      const message = typeof rec.message === "string" ? rec.message : `HTTP ${res.status}`
      throw new GurpurabError(`Gurpurab API: ${message}`)
    }
    if (!body || typeof body !== "object") throw new GurpurabError("Gurpurab API returned unexpected data")
    return body as Json
  } catch (e) {
    if (e instanceof GurpurabError) throw e
    if ((e as Error).name === "AbortError") throw new GurpurabError("Gurpurab API request timed out")
    throw new GurpurabError(`Gurpurab API request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Holiday names come in three shapes:
 *   { en, pa, transliteration }
 *   { guru: { en }, gurpurab: { en } }
 *   { person: { en }, event: { en } }
 * Flatten them to one English label.
 */
export function englishText(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  if (Array.isArray(value)) {
    return value
      .map((item) => englishText(item))
      .filter((item) => item.length > 0)
      .join(" — ")
  }
  if (value && typeof value === "object") {
    const rec = value as Json
    if (typeof rec.en === "string") return rec.en
    return Object.keys(rec)
      .filter((key) => key !== "pa" && key !== "transliteration")
      .map((key) => englishText(rec[key]))
      .filter((item) => item.length > 0)
      .join(" — ")
  }
  return ""
}

export function formatNanakshahi(value: unknown): string {
  const rec = asRecord(value)
  const monthName = asRecord(rec.monthName)
  const monthLabel = typeof monthName.en === "string" ? monthName.en : null
  const day = rec.day
  const year = rec.year
  if (monthLabel) return `${day} ${monthLabel} ${year} NS`
  return `${day}/${rec.month}/${year} NS`
}

function holidayLines(holiday: unknown, index: number, maxSignificance = 320): string[] {
  const rec = asRecord(holiday)
  const title = englishText(rec.name) || "(untitled holiday)"
  const type = typeof rec.type === "string" ? rec.type : "holiday"
  const meta: string[] = []
  if (typeof rec.gregorian === "string") meta.push(rec.gregorian)
  if (rec.nanakshahi) meta.push(formatNanakshahi(rec.nanakshahi))
  if (rec.isGurpurab === true) meta.push("Gurpurab")
  if (typeof rec.importance === "number") meta.push(`importance ${rec.importance}`)
  const lines = [`${index}. ${title} — ${type}`]
  if (meta.length > 0) lines.push(`   ${meta.join(" · ")}`)
  const significance = englishText(rec.significance)
  if (significance) {
    lines.push(`   ${significance.length > maxSignificance ? `${significance.slice(0, maxSignificance - 1)}…` : significance}`)
  }
  return lines
}

function dateResultLines(body: Json): string[] {
  const nanakshahi = asRecord(body.nanakshahi)
  const gregorian = typeof body.gregorian === "string" ? body.gregorian : "unknown date"
  const lines = [`Gregorian ${gregorian} · Nanakshahi ${formatNanakshahi(nanakshahi)}`]
  const holidays = asArray(body.holidays)
  if (holidays.length === 0) {
    lines.push("No holidays are listed for this date.")
  } else {
    lines.push(`Holidays (${holidays.length}):`)
    holidays.forEach((h, i) => lines.push(...holidayLines(h, i + 1)))
  }
  return lines
}

export async function today(): Promise<string> {
  const body = await getJson("/v1/today")
  const lines = dateResultLines(body)
  const next = asRecord(body.nextGurpurab)
  if (Object.keys(next).length > 0) {
    const when = typeof next.gregorian === "string" ? next.gregorian : "unknown date"
    const days = typeof next.daysUntil === "number" ? ` (in ${next.daysUntil} day${next.daysUntil === 1 ? "" : "s"})` : ""
    lines.push(`Next Gurpurab: ${englishText(next.name)} on ${when}${days}`)
  } else {
    lines.push("Next Gurpurab: none listed.")
  }
  return lines.join("\n")
}

export async function lookupDate(date: string): Promise<string> {
  const cleaned = date.trim()
  if (!/^(today|tomorrow|yesterday|\d{4}-\d{2}-\d{2})$/.test(cleaned)) {
    throw new GurpurabError("date must be today, tomorrow, yesterday, or YYYY-MM-DD")
  }
  const body = await getJson(`/v1/date/${encodeURIComponent(cleaned)}`)
  return dateResultLines(body).join("\n")
}

export async function nanakshahiToGregorian(year: number, month: number, day: number): Promise<string> {
  if (![year, month, day].every((n) => Number.isInteger(n))) throw new GurpurabError("year, month and day must be whole numbers")
  if (year < 1 || year > 1000) throw new GurpurabError("year must be 1 to 1000 (Nanakshahi)")
  if (month < 1 || month > 12) throw new GurpurabError("month must be 1 to 12 (1 = Chet ... 12 = Esfand)")
  if (day < 1 || day > 31) throw new GurpurabError("day must be 1 to 31")
  const body = await getJson(`/v1/ns/${year}/${month}/${day}`)
  const lines = [`Nanakshahi ${year}/${month}/${day}`]
  lines.push(...dateResultLines(body))
  return lines.join("\n")
}

export interface HolidaysOptions {
  year: number
  type?: string
  gurupurab?: boolean
  historical?: boolean
  guru?: number
  query?: string
  limit?: number
}

export async function holidays(opts: HolidaysOptions): Promise<string> {
  const year = opts.year
  if (!Number.isInteger(year) || year < 1 || year > 1000) throw new GurpurabError("year must be 1 to 1000 (Nanakshahi)")
  if (opts.type && !(HOLIDAY_TYPES as readonly string[]).includes(opts.type)) {
    throw new GurpurabError(`type must be one of: ${HOLIDAY_TYPES.join(", ")}`)
  }
  if (opts.guru !== undefined && (!Number.isInteger(opts.guru) || opts.guru < 1 || opts.guru > 11)) {
    throw new GurpurabError("guru must be 1 to 11")
  }
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 40), 1), 200)
  const body = await getJson("/v1/holidays", {
    year: String(year),
    type: opts.type,
    gurupurab: opts.gurupurab === undefined ? undefined : String(opts.gurupurab),
    historical: opts.historical === undefined ? undefined : String(opts.historical),
    guru: opts.guru === undefined ? undefined : String(opts.guru),
  })
  const all = asArray(body.holidays)
  const q = opts.query?.trim().toLowerCase() ?? ""
  const filtered = q
    ? all.filter((h) => {
        const rec = asRecord(h)
        return `${englishText(rec.name)} ${englishText(rec.significance)}`.toLowerCase().includes(q)
      })
    : all

  const filters: string[] = []
  if (opts.type) filters.push(`type=${opts.type}`)
  if (opts.gurupurab !== undefined) filters.push(`gurupurab=${opts.gurupurab}`)
  if (opts.historical !== undefined) filters.push(`historical=${opts.historical}`)
  if (opts.guru !== undefined) filters.push(`guru=${opts.guru}`)
  if (q) filters.push(`query="${opts.query?.trim()}"`)

  const header =
    `Nanakshahi year ${year} — ${filtered.length} ${filtered.length === 1 ? "holiday" : "holidays"}` +
    (filters.length > 0 ? ` (filters: ${filters.join(", ")})` : "") +
    (q ? ` of ${all.length}` : "")
  if (filtered.length === 0) return `${header}\nNo holidays match.`
  const shown = filtered.slice(0, limit)
  const lines = [header, ""]
  shown.forEach((h, i) => {
    lines.push(...holidayLines(h, i + 1, 220))
  })
  if (filtered.length > shown.length) {
    lines.push("", `Showing ${shown.length} of ${filtered.length}. Raise limit (max 200) or add a filter.`)
  }
  return lines.join("\n")
}

export async function upcomingHolidays(opts: { from?: string; guru?: number; limit?: number }): Promise<string> {
  if (opts.from !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(opts.from.trim())) {
    throw new GurpurabError("from must be YYYY-MM-DD")
  }
  if (opts.guru !== undefined && (!Number.isInteger(opts.guru) || opts.guru < 1 || opts.guru > 11)) {
    throw new GurpurabError("guru must be 1 to 11")
  }
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 5), 1), 100)
  const body = await getJson("/v1/holidays/upcoming", {
    from: opts.from?.trim(),
    guru: opts.guru === undefined ? undefined : String(opts.guru),
    limit: String(limit),
  })
  const items = asArray(body.holidays)
  const from = typeof body.from === "string" ? body.from : "today"
  const lines = [`Upcoming holidays from ${from}${opts.guru !== undefined ? ` (Guru ${opts.guru})` : ""} — ${items.length} shown`, ""]
  if (items.length === 0) {
    lines.push("No upcoming holidays found for these filters.")
    return lines.join("\n")
  }
  items.forEach((h, i) => lines.push(...holidayLines(h, i + 1, 200)))
  return lines.join("\n")
}

export async function calendarMeta(): Promise<string> {
  const body = await getJson("/v1/meta")
  const loadedThrough = asRecord(body.calendar).loadedThrough
  return `Gurpurab API calendar coverage — dates loaded through ${typeof loadedThrough === "string" ? loadedThrough : "unknown"}.`
}
