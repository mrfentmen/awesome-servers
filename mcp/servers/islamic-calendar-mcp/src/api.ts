/**
 * AlAdhan API — Hijri/Gregorian conversion, Islamic month calendar, Qibla
 * direction and the 99 Names of Allah. Keyless: no signup, no API key, no env vars.
 *
 * Source: https://aladhan.com/prayer-times-api
 */
const BASE = "https://api.aladhan.com/v1"
const SOURCE = "AlAdhan"

export class IslamicCalendarError extends Error {}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

const MAJOR_HOLIDAYS: Array<{ day: number; month: number; label: string }> = [
  { day: 1, month: 1, label: "Islamic New Year" },
  { day: 10, month: 1, label: "Ashura" },
  { day: 12, month: 3, label: "Mawlid al-Nabi (Birth of the Prophet)" },
  { day: 27, month: 7, label: "Isra and Mi'raj" },
  { day: 1, month: 9, label: "First day of Ramadan" },
  { day: 27, month: 9, label: "Laylat al-Qadr" },
  { day: 1, month: 10, label: "Eid al-Fitr" },
  { day: 9, month: 12, label: "Day of Arafah" },
  { day: 10, month: 12, label: "Eid al-Adha" },
]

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

function validateGregorian(date?: string): string {
  const value = (date ?? "").trim() || localToday()
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) throw new IslamicCalendarError("date must be YYYY-MM-DD")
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
    throw new IslamicCalendarError("date must be a real calendar day between 1900 and 2100")
  }
  return value
}

function toDmy(iso: string): string {
  const [y, m, d] = iso.split("-")
  return `${d}-${m}-${y}`
}

function fromDmy(dmy: string): string {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dmy)
  if (!m) return dmy
  return `${m[3]}-${m[2]}-${m[1]}`
}

function prettyGregorian(day: number, monthName: string, year: number, weekday?: string): string {
  return `${weekday ? `${weekday}, ` : ""}${day} ${monthName} ${year}`
}

function holidaysOf(hijri: Record<string, any>): string[] {
  const names = [...list(hijri?.holidays), ...list(hijri?.adjustedHolidays)].map(clean).filter(Boolean)
  return [...new Set(names)]
}

class HttpError extends IslamicCalendarError {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

const MIN_GAP_MS = 300
const MAX_429_RETRIES = 3
let queue: Promise<void> = Promise.resolve()

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** AlAdhan rate-limits bursts (HTTP 429), so requests go out one at a time with a gap. */
function paced<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    try {
      return await task()
    } finally {
      await wait(MIN_GAP_MS)
    }
  })
  queue = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

async function fetchJsonOnce(path: string): Promise<Record<string, any>> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(BASE + path, {
      signal: ctrl.signal,
      headers: { "user-agent": "islamic-calendar-mcp", accept: "application/json" },
    })
    if (!res.ok) {
      let detail = ""
      try {
        const body = (await res.json()) as { data?: string; status?: string }
        if (body?.data) detail = `: ${String(body.data)}`
      } catch {
        // non-JSON error body: keep status only
      }
      throw new HttpError(`${SOURCE} responded HTTP ${res.status}${detail}`, res.status)
    }
    const body = (await res.json()) as Record<string, any>
    if (body?.code !== undefined && body.code !== 200) {
      throw new IslamicCalendarError(`${SOURCE} error: ${clean(body?.data) || clean(body?.status) || "unknown error"}`)
    }
    return body
  } catch (e) {
    if (e instanceof IslamicCalendarError) throw e
    if ((e as Error).name === "AbortError") throw new IslamicCalendarError(`${SOURCE} request timed out`)
    throw new IslamicCalendarError(`${SOURCE} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function getJson(path: string): Promise<Record<string, any>> {
  const key = `get|${path}`
  const hit = cache.get(key)
  if (hit) return hit as Record<string, any>
  try {
    const body = await paced(async () => {
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await fetchJsonOnce(path)
        } catch (e) {
          if (e instanceof HttpError && e.status === 429 && attempt < MAX_429_RETRIES) {
            await wait(1500 * (attempt + 1))
            continue
          }
          throw e
        }
      }
    })
    cache.set(key, body)
    return body
  } catch (e) {
    if (e instanceof IslamicCalendarError) throw e
    throw new IslamicCalendarError(`${SOURCE} request failed: ${(e as Error).message}`)
  }
}

async function gToH(iso: string): Promise<Record<string, any>> {
  const body = await getJson(`/gToH?date=${toDmy(iso)}`)
  if (!body.data?.hijri) throw new IslamicCalendarError(`${SOURCE} returned unexpected conversion data`)
  return body.data as Record<string, any>
}

async function hToG(day: number, month: number, year: number): Promise<Record<string, any>> {
  const dmy = `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`
  const body = await getJson(`/hToG?date=${dmy}`)
  if (!body.data?.gregorian) throw new IslamicCalendarError(`${SOURCE} returned unexpected conversion data`)
  return body.data as Record<string, any>
}

async function currentHijri(): Promise<{ year: number; month: number }> {
  const today = await gToH(localToday())
  return {
    year: Number(today.hijri.year),
    month: Number(today.hijri.month?.number),
  }
}

function gregorianLine(g: Record<string, any>): string {
  const day = Number(g?.day)
  const monthName = clean(g?.month?.en)
  const year = Number(g?.year)
  const weekday = clean(g?.weekday?.en)
  return prettyGregorian(day, monthName, year, weekday)
}

function hijriLine(h: Record<string, any>): string {
  const day = Number(h?.day)
  const month = clean(h?.month?.en)
  const year = clean(h?.year)
  const abbr = clean(h?.designation?.abbreviated) || "AH"
  return `${day} ${month} ${year} ${abbr}`
}

function conversionLines(g: Record<string, any>, h: Record<string, any>): string[] {
  const holidays = holidaysOf(h)
  const lines = [
    `Gregorian: ${gregorianLine(g)}`,
    `Hijri: ${hijriLine(h)}${clean(h?.weekday?.en) ? ` (${clean(h.weekday.en)})` : ""}`,
    `Holidays / observances: ${holidays.length ? holidays.join("; ") : "none"}`,
  ]
  if (clean(h?.method)) lines.push(`Hijri method: ${clean(h.method)}`)
  return lines
}

export async function gregorianToHijri(opts: { date?: string }): Promise<string> {
  const date = validateGregorian(opts.date)
  const data = await gToH(date)
  return [`Hijri date for ${date}`, "", ...conversionLines(data.gregorian, data.hijri)].join("\n")
}

export async function hijriToGregorian(opts: { day: number; month: number; year: number }): Promise<string> {
  const { day, month, year } = opts
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new IslamicCalendarError("month must be an integer between 1 and 12")
  }
  if (!Number.isInteger(day) || day < 1 || day > 30) {
    throw new IslamicCalendarError("day must be an integer between 1 and 30")
  }
  if (!Number.isInteger(year) || year < 1 || year > 1600) {
    throw new IslamicCalendarError("year must be an integer between 1 and 1600 (Hijri year)")
  }
  const data = await hToG(day, month, year)
  return [`Gregorian date for ${day} ${String(month).padStart(2, "0")}-${year} AH`, "", ...conversionLines(data.gregorian, data.hijri)].join("\n")
}

export async function islamicHolidays(opts: { year?: number }): Promise<string> {
  let year = opts.year
  if (year === undefined) year = (await currentHijri()).year
  if (!Number.isInteger(year) || year < 1 || year > 1600) {
    throw new IslamicCalendarError("year must be an integer between 1 and 1600 (Hijri year)")
  }
  const dates = await Promise.all(
    MAJOR_HOLIDAYS.map(async (h) => {
      const data = await hToG(h.day, h.month, year as number)
      const monthName = clean(data.gregorian?.month?.en)
      return {
        iso: fromDmy(clean(data.gregorian?.date)),
        date: gregorianLine(data.gregorian),
        weekday: clean(data.gregorian?.weekday?.en),
        hijri: `${h.day} ${clean(data.hijri?.month?.en)} ${year}`,
        label: h.label,
        monthDay: `${h.day} ${monthName}`,
      }
    })
  )
  dates.sort((a, b) => a.iso.localeCompare(b.iso))
  const lines = [`Islamic holidays — Hijri year ${year} AH (${dates.length})`, ""]
  for (const d of dates) {
    lines.push(`- ${d.label} (${d.hijri}) — ${d.date}`)
  }
  lines.push("", "Dates follow AlAdhan's calculated Hijri calendar; local moon sighting can shift a day.")
  return lines.join("\n")
}

export async function hijriMonth(opts: { year?: number; month?: number }): Promise<string> {
  const current = await currentHijri()
  const year = opts.year ?? current.year
  if (!Number.isInteger(year) || year < 1 || year > 1600) {
    throw new IslamicCalendarError("year must be an integer between 1 and 1600 (Hijri year)")
  }
  let month = opts.month
  if (month === undefined) month = opts.year === undefined ? current.month : 1
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new IslamicCalendarError("month must be an integer between 1 and 12")
  }
  const first = await hToG(1, month, year)
  const daysInMonth = Number(first.hijri?.month?.days) || 30
  const last = await hToG(daysInMonth, month, year)
  const firstIso = fromDmy(clean(first.gregorian?.date))
  const lastIso = fromDmy(clean(last.gregorian?.date))
  const [fy, fm] = firstIso.split("-").map(Number)
  const [ly, lm] = lastIso.split("-").map(Number)

  const months: Array<[number, number]> = []
  let y = fy
  let m = fm
  while ((y < ly || (y === ly && m <= lm)) && months.length < 3) {
    months.push([y, m])
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  const calendars = await Promise.all(months.map(([gy, gm]) => getJson(`/gToHCalendar/${gm}/${gy}`)))
  const byDay = new Map<number, { day: number; gregorian: string; holidays: string[] }>()
  for (const body of calendars) {
    for (const entry of list(body.data)) {
      const h = entry?.hijri
      const g = entry?.gregorian
      if (!h || !g) continue
      if (Number(h.year) !== year || Number(h.month?.number) !== month) continue
      const day = Number(h.day)
      if (!Number.isInteger(day) || byDay.has(day)) continue
      byDay.set(day, {
        day,
        gregorian: prettyGregorian(Number(g.day), clean(g.month?.en), Number(g.year), clean(g.weekday?.en)),
        holidays: holidaysOf(h),
      })
    }
  }
  const monthName = clean(first.hijri?.month?.en) || `Month ${month}`
  const rows = [...byDay.values()].sort((a, b) => a.day - b.day)
  if (!rows.length) {
    return `No calendar days found for ${monthName} ${year} AH.`
  }
  const lines = [
    `Hijri month — ${monthName} ${year} AH (${rows.length} days)`,
    `Gregorian range: ${firstIso} to ${lastIso}`,
    "",
  ]
  for (const r of rows) {
    lines.push(`- ${r.day} ${monthName} ${year} — ${r.gregorian}${r.holidays.length ? ` · ${r.holidays.join("; ")}` : ""}`)
  }
  return lines.join("\n")
}

export async function qibla(opts: { latitude: number; longitude: number }): Promise<string> {
  const { latitude, longitude } = opts
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new IslamicCalendarError("latitude must be between -90 and 90")
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new IslamicCalendarError("longitude must be between -180 and 180")
  }
  const body = await getJson(`/qibla/${latitude}/${longitude}`)
  const direction = Number(body.data?.direction)
  if (!Number.isFinite(direction)) throw new IslamicCalendarError(`${SOURCE} returned no Qibla direction`)
  return [
    `Qibla direction — ${latitude}, ${longitude}`,
    "",
    `Bearing: ${direction.toFixed(2)}° from true north (clockwise)`,
    "Face this bearing to face the Kaaba in Makkah.",
  ].join("\n")
}

export async function asmaAlHusna(opts: { number?: number }): Promise<string> {
  const body = await getJson("/asmaAlHusna")
  const rows = list(body.data)
  if (!rows.length) throw new IslamicCalendarError(`${SOURCE} returned no Names of Allah`)
  if (opts.number !== undefined) {
    if (!Number.isInteger(opts.number) || opts.number < 1 || opts.number > 99) {
      throw new IslamicCalendarError("number must be an integer between 1 and 99")
    }
    const row = rows.find((r) => Number(r?.number) === opts.number)
    if (!row) throw new IslamicCalendarError(`Name number ${opts.number} was not found`)
    return [
      `Name ${row.number}: ${clean(row.transliteration)}`,
      `Arabic: ${clean(row.name)}`,
      `Meaning: ${clean(row.en?.meaning)}`,
    ].join("\n")
  }
  const lines = [`The 99 Names of Allah — ${rows.length} names`, ""]
  for (const row of rows) {
    lines.push(`${row.number}. ${clean(row.transliteration)} — ${clean(row.en?.meaning)} · ${clean(row.name)}`)
  }
  return lines.join("\n")
}
