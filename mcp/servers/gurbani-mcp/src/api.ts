/**
 * Sikh scripture — GurbaniNow API (api.gurbaninow.com). Keyless: no signup, no
 * API key, no environment variables.
 *
 * Sources:
 *   https://api.gurbaninow.com/v2/ang/:page[/:source]
 *   https://api.gurbaninow.com/v2/shabad/:id
 *   https://api.gurbaninow.com/v2/line/:id
 *   https://api.gurbaninow.com/v2/hukamnama/today
 *   https://api.gurbaninow.com/v2/hukamnama/:year/:month/:day
 */
const BASE = "https://api.gurbaninow.com"
const UA = "awesome-servers-mcp/1.0 (gurbani-mcp)"
const MAX_TEXT = 20000

export class GurbaniError extends Error {}

interface GurbaniLine {
  id?: string
  shabadid?: string
  gurmukhi?: { unicode?: string; akhar?: string }
  translation?: {
    english?: { default?: string }
    punjabi?: { default?: { unicode?: string } }
  }
  transliteration?: {
    english?: { text?: string }
    devanagari?: { text?: string }
  }
  linenum?: number
}

interface LineWrap {
  line?: GurbaniLine
}

export const SOURCES: Record<string, string> = {
  G: "Sri Guru Granth Sahib Ji",
  D: "Sri Dasam Granth",
  B: "Bhai Gurdas Ji Vaaran",
  N: "Bhai Nand Lal Ji Guzals",
  A: "Amrit Keertan",
  U: "Uggardanti",
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson(path: string): Promise<Record<string, unknown>> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit) return hit as Record<string, unknown>
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new GurbaniError(`GurbaniNow responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new GurbaniError("GurbaniNow returned invalid JSON")
    }
    if (!data || typeof data !== "object") throw new GurbaniError("GurbaniNow returned an empty reply")
    const record = data as Record<string, unknown>
    const err = record.error
    if (err) {
      const message =
        typeof err === "object" && err !== null && "message" in err
          ? String((err as { message?: unknown }).message)
          : String(err)
      throw new GurbaniError(`GurbaniNow error: ${message}`)
    }
    cache.set(url, record)
    return record
  } catch (e) {
    if (e instanceof GurbaniError) throw e
    if ((e as Error).name === "AbortError") throw new GurbaniError("GurbaniNow request timed out")
    throw new GurbaniError(`GurbaniNow request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function validateSource(source?: string): string {
  const key = (source ?? "G").trim().toUpperCase()
  if (!SOURCES[key]) {
    throw new GurbaniError(`source must be one of: ${Object.keys(SOURCES).join(", ")}`)
  }
  return key
}

function validateId(value: string, label: string): string {
  const id = (value ?? "").trim()
  if (!/^[A-Za-z0-9]{1,12}$/.test(id)) {
    throw new GurbaniError(`${label} must be 1 to 12 letters or digits`)
  }
  return id
}

function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function formatLine(wrap: LineWrap, index: number): string {
  const line = wrap.line ?? {}
  const gurmukhi = cleanText(line.gurmukhi?.unicode ?? line.gurmukhi?.akhar)
  const translit = cleanText(line.transliteration?.english?.text ?? line.transliteration?.devanagari?.text)
  const english = cleanText(line.translation?.english?.default)
  const lines = [`${index}. ${gurmukhi || "(no Gurmukhi text)"}`]
  if (translit) lines.push(`   Transliteration: ${translit}`)
  if (english) lines.push(`   English: ${english}`)
  return lines.join("\n")
}

function formatLines(wraps: LineWrap[]): string {
  const lines = wraps.map((wrap, i) => formatLine(wrap, i + 1))
  const body = lines.join("\n\n")
  if (body.length > MAX_TEXT) {
    return `${body.slice(0, MAX_TEXT)}\n\n… [truncated: ${body.length} characters total]`
  }
  return body
}

function linesOf(value: unknown): LineWrap[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is LineWrap => Boolean(item) && typeof item === "object" && "line" in item)
}

function sourceEnglish(data: Record<string, unknown>): string {
  const source = data.source as { english?: string } | undefined
  return source?.english ?? SOURCES.G
}

export async function getAng(opts: { ang: number; source?: string }): Promise<string> {
  const source = validateSource(opts.source)
  const ang = opts.ang
  const max = source === "G" ? 1430 : 10000
  if (!Number.isInteger(ang) || ang < 1 || ang > max) {
    throw new GurbaniError(`ang must be an integer between 1 and ${max} for source ${source}`)
  }
  const path = source === "G" ? `/v2/ang/${ang}` : `/v2/ang/${ang}/${source}`
  const data = await getJson(path)
  const wraps = linesOf(data.page)
  if (!wraps.length) throw new GurbaniError(`GurbaniNow returned no lines for Ang ${ang}`)
  const name = sourceEnglish(data)
  return [`${name} — Ang ${ang} (${wraps.length} lines)`, "", formatLines(wraps)].join("\n")
}

export async function getShabad(opts: { shabadId: string }): Promise<string> {
  const id = validateId(opts.shabadId, "shabad_id")
  const data = await getJson(`/v2/shabad/${id}`)
  const info = (data.shabadinfo ?? {}) as {
    pageno?: number
    source?: { english?: string }
    writer?: { english?: string }
    raag?: { english?: string }
  }
  const wraps = linesOf(data.shabad)
  if (!wraps.length) throw new GurbaniError(`GurbaniNow returned no lines for shabad ${id}`)
  const header = [`Shabad ${id}${info.pageno ? ` — Ang ${info.pageno}` : ""}`]
  const meta = [info.writer?.english, info.raag?.english, info.source?.english].filter(Boolean)
  if (meta.length) header.push(meta.join(" · "))
  return [...header, "", formatLines(wraps)].join("\n")
}

export async function getLine(opts: { lineId: string }): Promise<string> {
  const id = validateId(opts.lineId, "line_id")
  const data = await getJson(`/v2/line/${id}`)
  const wrap = data.line as GurbaniLine | undefined
  if (!wrap) throw new GurbaniError(`GurbaniNow returned no line for id ${id}`)
  const gurmukhi = cleanText(wrap.gurmukhi?.unicode ?? wrap.gurmukhi?.akhar)
  const translit = cleanText(wrap.transliteration?.english?.text ?? wrap.transliteration?.devanagari?.text)
  const english = cleanText(wrap.translation?.english?.default)
  const lines = [`Line ${id}`, "", gurmukhi || "(no Gurmukhi text)"]
  if (translit) lines.push("", `Transliteration: ${translit}`)
  if (english) lines.push("", `English: ${english}`)
  return lines.join("\n")
}

function parseDate(date: string): { y: number; m: number; d: number; label: string } {
  const value = date.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new GurbaniError("date must be YYYY-MM-DD")
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new GurbaniError("date is not a real calendar day")
  }
  if (Date.UTC(y, m - 1, d) < Date.UTC(2002, 0, 1)) {
    throw new GurbaniError("Hukamnama archives start on 2002-01-01")
  }
  return { y, m, d, label: value }
}

export async function dailyHukamnama(opts: { date?: string }): Promise<string> {
  const date = opts.date?.trim()
  let path = "/v2/hukamnama/today"
  let requested = ""
  if (date) {
    const parsed = parseDate(date)
    path = `/v2/hukamnama/${parsed.y}/${parsed.m}/${parsed.d}`
    requested = parsed.label
  }
  const data = await getJson(path)
  const wraps = linesOf(data.hukamnama)
  if (!wraps.length) throw new GurbaniError(`GurbaniNow returned no Hukamnama${requested ? ` for ${requested}` : ""}`)
  const dateInfo = (data.date ?? {}) as {
    gregorian?: { day?: string; date?: number; month?: string; year?: number }
    nanakshahi?: { english?: { month?: string; date?: number; year?: number } }
  }
  const g = dateInfo.gregorian
  const ns = dateInfo.nanakshahi?.english
  const gregorianLabel = g?.day && g?.date && g?.month && g?.year ? `${g.day}, ${g.date} ${g.month} ${g.year}` : requested || "Today"
  const nsLabel = ns?.month && ns?.date !== undefined && ns?.year ? `${ns.month} ${ns.date}, ${ns.year} NS` : ""
  const info = (data.hukamnamainfo ?? {}) as {
    pageno?: number
    source?: { english?: string }
    writer?: { english?: string }
    raag?: { english?: string }
  }
  const header = [`Hukamnama — ${gregorianLabel}${nsLabel ? ` (${nsLabel})` : ""}`]
  const meta = [info.pageno ? `Ang ${info.pageno}` : "", info.writer?.english, info.raag?.english, info.source?.english].filter(Boolean)
  if (meta.length) header.push(meta.join(" · "))
  return [...header, "", formatLines(wraps)].join("\n")
}
