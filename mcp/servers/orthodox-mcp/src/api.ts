/**
 * Eastern Orthodox calendar, daily readings and saints' lives — orthocal.info.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://orthocal.info/api/:calendar/YYYY/MM/DD/
 *   https://orthocal.info/api/:calendar/YYYY/MM/
 *   https://orthocal.info/api/:calendar/              (today)
 *
 * Calendars: gregorian (default), julian, greek-gregorian, greek-julian.
 */
const BASE = "https://orthocal.info/api"
const UA = "awesome-servers-mcp/1.0 (orthodox-mcp)"
const MAX_TEXT = 18000

export class OrthodoxError extends Error {}

export const CALENDARS = {
  gregorian: { path: "gregorian", label: "Gregorian (Revised Julian)" },
  julian: { path: "julian", label: "Julian (Old Calendar)" },
  "greek-gregorian": { path: "greek/gregorian", label: "Greek (Gregorian)" },
  "greek-julian": { path: "greek/julian", label: "Greek (Julian)" },
} as const

export type CalendarId = keyof typeof CALENDARS

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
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

interface PassageVerse {
  book?: string
  chapter?: number
  verse?: number
  content?: string
  paragraph_start?: boolean
}

interface Reading {
  source?: string
  book?: string
  description?: string
  display?: string
  short_display?: string
  passage?: PassageVerse[]
}

interface Story {
  title?: string
  story?: string
}

interface OrthodoxDay {
  year: number
  month: number
  day: number
  weekday?: number
  tone?: number
  titles?: string[]
  summary_title?: string
  feast_level?: number
  feast_level_description?: string
  fast_level_desc?: string
  fast_exception_desc?: string
  fast_abstentions?: string[]
  saints?: string[]
  service_notes?: string
  readings?: Reading[]
  stories?: Story[]
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function parseCalendar(calendar?: string): { id: CalendarId; path: string; label: string } {
  const id = (calendar ?? "gregorian").trim().toLowerCase() as CalendarId
  const entry = CALENDARS[id]
  if (!entry) throw new OrthodoxError(`calendar must be one of: ${Object.keys(CALENDARS).join(", ")}`)
  return { id, path: entry.path, label: entry.label }
}

function parseDate(date?: string): { y: number; m: number; d: number } | null {
  if (date === undefined) return null
  const value = date.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new OrthodoxError("date must be YYYY-MM-DD")
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new OrthodoxError("date is not a real calendar day")
  }
  if (y < 1900 || y > 2100) throw new OrthodoxError("date must be between 1900-01-01 and 2100-12-31")
  return { y, m, d }
}

async function getJson(url: string): Promise<unknown> {
  const hit = cache.get(url)
  if (hit !== undefined) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new OrthodoxError(`orthocal.info responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new OrthodoxError("orthocal.info returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new OrthodoxError("orthocal.info returned an empty reply")
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof OrthodoxError) throw e
    if ((e as Error).name === "AbortError") throw new OrthodoxError("orthocal.info request timed out")
    throw new OrthodoxError(`orthocal.info request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function loadDay(calendar?: string, date?: string): Promise<{ day: OrthodoxDay; cal: { id: CalendarId; label: string } }> {
  const cal = parseCalendar(calendar)
  const parsed = parseDate(date)
  const suffix = parsed ? `${parsed.y}/${parsed.m}/${parsed.d}/` : ""
  const data = await getJson(`${BASE}/${cal.path}/${suffix}`)
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new OrthodoxError("orthocal.info returned an unexpected reply")
  }
  return { day: data as OrthodoxDay, cal }
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
}

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code.startsWith("#")) {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match
  })
}

function htmlToText(html: string): string {
  const h = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(?:p|div|h[1-6]|li|blockquote|tr)\s*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
  return decodeEntities(h)
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function dateLabel(day: OrthodoxDay): string {
  const weekday = typeof day.weekday === "number" && WEEKDAYS[day.weekday] ? `${WEEKDAYS[day.weekday]}, ` : ""
  const month = MONTHS[(day.month ?? 1) - 1] ?? ""
  return `${weekday}${day.day} ${month} ${day.year}`
}

function cap(text: string, hint: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total${hint ? `; ${hint}` : ""}]`
}

export async function getDay(opts: { date?: string; calendar?: string }): Promise<string> {
  const { day, cal } = await loadDay(opts.calendar, opts.date)
  const lines = [`Orthodox calendar — ${dateLabel(day)} (${cal.id})`, ""]
  const titles = day.titles ?? []
  if (titles.length) for (const t of titles) lines.push(t)
  else if (day.summary_title) lines.push(day.summary_title)
  if (day.feast_level_description) {
    lines.push(`Feast: ${day.feast_level_description}${typeof day.feast_level === "number" ? ` (level ${day.feast_level})` : ""}`)
  }
  if (day.fast_level_desc) {
    const abstain = day.fast_abstentions?.length ? ` — abstain from: ${day.fast_abstentions.join(", ")}` : ""
    lines.push(`Fast: ${day.fast_level_desc}${abstain}`)
  }
  if (day.fast_exception_desc) lines.push(`Fast exception: ${day.fast_exception_desc}`)
  if (typeof day.tone === "number") lines.push(`Tone: ${day.tone}`)
  if (day.saints?.length) {
    lines.push("", "Saints:")
    for (const s of day.saints) lines.push(`- ${s}`)
  }
  const readings = day.readings ?? []
  lines.push("", "Readings:")
  if (readings.length) {
    for (const r of readings) lines.push(`- ${r.source ?? "Reading"}: ${r.display ?? r.short_display ?? "(reference unavailable)"}`)
  } else {
    lines.push("- none listed")
  }
  if (day.service_notes) lines.push("", `Service notes: ${day.service_notes}`)
  lines.push("", "Use get_readings for the full reading texts and get_saints for the lives of the saints.")
  return cap(lines.join("\n"), "use get_readings or get_saints for one part")
}

export async function getReadings(opts: { date?: string; calendar?: string }): Promise<string> {
  const { day, cal } = await loadDay(opts.calendar, opts.date)
  const header = `Orthodox readings — ${dateLabel(day)} (${cal.id})`
  const readings = day.readings ?? []
  if (!readings.length) return `${header}\n\nNo readings are listed for this day.`
  const lines = [header]
  for (const r of readings) {
    lines.push("", `## ${r.source ?? "Reading"} — ${r.display ?? r.short_display ?? ""}`)
    if (r.description) lines.push(r.description)
    const passage = r.passage ?? []
    if (!passage.length) {
      lines.push("(orthocal.info did not include the verse text for this reading.)")
      continue
    }
    const body: string[] = []
    for (const v of passage) {
      const content = String(v.content ?? "").trim()
      if (!content) continue
      const ref = typeof v.chapter === "number" && typeof v.verse === "number" ? `${v.chapter}:${v.verse} ` : ""
      if (v.paragraph_start && body.length) body.push("")
      body.push(`${ref}${content}`)
    }
    if (body.length) lines.push(body.join("\n"))
  }
  return cap(lines.join("\n"), "the reading continues in the full text at orthocal.info")
}

export async function getSaints(opts: { date?: string; calendar?: string }): Promise<string> {
  const { day, cal } = await loadDay(opts.calendar, opts.date)
  const header = `Orthodox saints — ${dateLabel(day)} (${cal.id})`
  const saints = day.saints ?? []
  const stories = day.stories ?? []
  const lines = [header]
  if (saints.length) {
    lines.push("", "Commemorated:")
    for (const s of saints) lines.push(`- ${s}`)
  }
  if (!stories.length) {
    lines.push("", "No saint lives are available for this day.")
    return cap(lines.join("\n"), "")
  }
  for (const story of stories) {
    const body = htmlToText(String(story.story ?? ""))
    if (!body) continue
    lines.push("", `## ${story.title ?? "Saint"}`, "", body)
  }
  return cap(lines.join("\n"), "use get_day for the full list of saints")
}

export async function getMonth(opts: { year: number; month: number; calendar?: string }): Promise<string> {
  const cal = parseCalendar(opts.calendar)
  const year = opts.year
  const month = opts.month
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new OrthodoxError("year must be an integer between 1900 and 2100")
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new OrthodoxError("month must be an integer between 1 and 12")
  }
  const data = await getJson(`${BASE}/${cal.path}/${year}/${month}/`)
  if (!Array.isArray(data)) throw new OrthodoxError("orthocal.info returned an unexpected month reply")
  const days = data as OrthodoxDay[]
  if (!days.length) throw new OrthodoxError(`orthocal.info returned no days for ${year}-${String(month).padStart(2, "0")}`)
  const lines = [`Orthodox calendar — ${MONTHS[month - 1]} ${year} (${cal.id}, ${days.length} days)`, ""]
  for (const d of days) {
    const title = (d.titles ?? []).join("; ") || "—"
    const feast = d.feast_level ? ` · feast: ${d.feast_level_description ?? `level ${d.feast_level}`}` : ""
    const fast = d.fast_level_desc ? ` · fast: ${d.fast_level_desc}` : ""
    const saints = d.saints?.length ? ` · ${d.saints.join("; ")}` : ""
    lines.push(`${d.day} — ${title}${feast}${fast}${saints}`)
  }
  lines.push("", "Call get_day with a date (YYYY-MM-DD) for one day, or get_readings for the readings.")
  return cap(lines.join("\n"), "use get_day for one day's details")
}
