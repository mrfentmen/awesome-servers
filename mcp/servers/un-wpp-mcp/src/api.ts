/**
 * UN World Population Prospects — Data Portal API v1.
 * https://population.un.org/dataportalapi
 *
 * Indicators and locations are keyless. The /data endpoint needs a free Bearer
 * token in UN_POPULATION_TOKEN (401 without it).
 */
const UA = "awesome-servers-mcp/1.0 (un-wpp-mcp)"
const BASE = "https://population.un.org/dataportalapi/api/v1"
const MAX_TEXT = 18000

export class WppError extends Error {}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function text(v: unknown): string | undefined {
  if (typeof v === "string") {
    const s = v.trim()
    return s === "" ? undefined : s
  }
  if (typeof v === "number" && Number.isFinite(v)) return String(v)
  return undefined
}

function num(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v)
  return undefined
}

function field(o: Record<string, unknown>, ...names: string[]): unknown {
  const lower = new Map(Object.keys(o).map((k) => [k.toLowerCase(), o[k]]))
  for (const n of names) {
    const v = lower.get(n.toLowerCase())
    if (v !== undefined && v !== null && v !== "") return v
  }
  return undefined
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export function getToken(): string {
  const t = process.env.UN_POPULATION_TOKEN?.trim()
  if (!t) throw new WppError("UN_POPULATION_TOKEN is not set. Request a free API token at https://population.un.org/dataportalapi")
  return t
}

async function request(url: string, auth: boolean): Promise<unknown> {
  const headers: Record<string, string> = { "User-Agent": UA, Accept: "application/json" }
  if (auth) headers.Authorization = `Bearer ${getToken()}`
  let res: Response
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) })
  } catch (e) {
    throw new WppError(`UN Population API request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new WppError(
        `UN Population API rejected the token (HTTP ${res.status}). Check UN_POPULATION_TOKEN — request a free token at https://population.un.org/dataportalapi`
      )
    }
    const detail = body.trim().slice(0, 200)
    throw new WppError(`UN Population API responded HTTP ${res.status}${detail ? `: ${detail}` : ""}`)
  }
  try {
    return JSON.parse(body)
  } catch {
    throw new WppError("UN Population API returned invalid JSON")
  }
}

export interface WppIndicator {
  id: number
  name: string
  shortName: string
  description: string
  displayName: string
  unit: string
}

export function parseIndicators(payload: unknown): WppIndicator[] {
  const rows = Array.isArray(payload) ? payload : isRecord(payload) && Array.isArray(payload.data) ? payload.data : null
  if (!rows) throw new WppError("UN Population API returned an unexpected indicators response")
  const out: WppIndicator[] = []
  for (const item of rows) {
    if (!isRecord(item)) continue
    const id = num(field(item, "id"))
    const name = text(field(item, "name"))
    if (id === undefined || !name) continue
    out.push({
      id,
      name,
      shortName: text(field(item, "shortName")) ?? "",
      description: text(field(item, "description")) ?? "",
      displayName: text(field(item, "displayName")) ?? "",
      unit: text(field(item, "unitShortLabel")) ?? "",
    })
  }
  if (out.length === 0) throw new WppError("UN Population API returned no indicators")
  return out
}

export interface WppLocation {
  id: number
  name: string
  iso2: string
  iso3: string
}

export function parseLocations(payload: unknown): WppLocation[] {
  const rows = Array.isArray(payload) ? payload : isRecord(payload) && Array.isArray(payload.data) ? payload.data : null
  if (!rows) throw new WppError("UN Population API returned an unexpected locations response")
  const out: WppLocation[] = []
  for (const item of rows) {
    if (!isRecord(item)) continue
    const id = num(field(item, "id"))
    const name = text(field(item, "name"))
    if (id === undefined || !name) continue
    out.push({
      id,
      name,
      iso2: text(field(item, "iso2")) ?? "",
      iso3: text(field(item, "iso3")) ?? "",
    })
  }
  if (out.length === 0) throw new WppError("UN Population API returned no locations")
  return out
}

export async function listIndicators(query?: string, limit = 25): Promise<string> {
  const all = parseIndicators(await request(`${BASE}/Indicators?pageSize=100&format=json`, false))
  const q = query?.trim()
  const ql = q?.toLowerCase()
  const hits = ql
    ? all.filter(
        (i) =>
          i.name.toLowerCase().includes(ql) ||
          i.shortName.toLowerCase().includes(ql) ||
          i.description.toLowerCase().includes(ql) ||
          i.displayName.toLowerCase().includes(ql) ||
          String(i.id) === ql
      )
    : all
  if (hits.length === 0) throw new WppError(`No UN WPP indicators match "${q}". Try list_indicators without a query to see all ${all.length}.`)
  const shown = hits.slice(0, limit)
  const lines = shown.map((i) => {
    const desc = i.description ? ` — ${i.description.slice(0, 140)}${i.description.length > 140 ? "…" : ""}` : ""
    return `- ${i.id}: ${i.name}${i.shortName ? ` [${i.shortName}]` : ""}${desc}`
  })
  const head = `UN World Population Prospects — indicators (showing ${shown.length} of ${hits.length}${q ? ` matching "${q}"` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function listLocations(query?: string, limit = 50): Promise<string> {
  const all = parseLocations(await request(`${BASE}/locations?pageSize=300&format=json`, false))
  const q = query?.trim()
  const ql = q?.toLowerCase()
  const hits = ql
    ? all.filter(
        (l) =>
          l.name.toLowerCase().includes(ql) ||
          l.iso2.toLowerCase() === ql ||
          l.iso3.toLowerCase() === ql ||
          String(l.id) === ql
      )
    : all
  if (hits.length === 0) throw new WppError(`No UN WPP locations match "${q}". Try list_locations without a query to see all ${all.length}.`)
  const shown = hits.slice(0, limit)
  const lines = shown.map((l) => `- ${l.id}: ${l.name}${l.iso3 ? ` (${l.iso3}${l.iso2 ? `, ${l.iso2}` : ""})` : ""}`)
  const head = `UN World Population Prospects — locations (showing ${shown.length} of ${hits.length}${q ? ` matching "${q}"` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export interface PopulationQuery {
  indicators: string
  locations: string
  startYear: number
  endYear: number
  variant?: string
  sex?: string
  category?: string
  page?: number
  pageSize?: number
}

export function formatObservation(item: unknown): string | null {
  if (!isRecord(item)) return null
  const year = text(field(item, "year", "timeLabel", "timeMid", "timeId", "timeSlotName")) ?? "?"
  const value = text(field(item, "valueFormatted", "value", "cellValue")) ?? "n/a"
  const indicator = text(field(item, "indicatorDisplayName", "indicator", "indicatorName"))
  const location = text(field(item, "location", "locationDisplayName", "locationName"))
  const iso3 = text(field(item, "iso3"))
  const parts = [
    location ? `${location}${iso3 ? `, ${iso3}` : ""}` : iso3,
    text(field(item, "variant", "variantShortName", "variantLabel")),
    text(field(item, "sex", "sexName")),
    text(field(item, "ageLabel", "age", "ageMid", "ageName")),
  ].filter((p): p is string => Boolean(p))
  return `- ${year}${indicator ? ` | ${indicator}` : ""}: ${value}${parts.length ? ` (${parts.join("; ")})` : ""}`
}

export async function populationData(q: PopulationQuery): Promise<string> {
  const ids = /^\d+(,\d+)*$/
  if (!ids.test(q.indicators)) throw new WppError("indicators must be comma-separated numeric IDs from list_indicators (e.g. 49 or 49,47)")
  if (!ids.test(q.locations)) throw new WppError("locations must be comma-separated numeric IDs from list_locations (e.g. 4 or 4,840)")
  if (q.indicators.length > 200 || q.locations.length > 200) {
    throw new WppError("Pass a shorter list of indicator and location IDs per request")
  }
  for (const [label, y] of [["start_year", q.startYear], ["end_year", q.endYear]] as const) {
    if (!Number.isInteger(y) || y < 1950 || y > 2100) throw new WppError(`${label} must be an integer from 1950 to 2100`)
  }
  if (q.startYear > q.endYear) throw new WppError("start_year must be less than or equal to end_year")
  const page = q.page ?? 1
  const pageSize = q.pageSize ?? 50
  if (!Number.isInteger(page) || page < 1) throw new WppError("page must be a positive integer")
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 1000) throw new WppError("page_size must be an integer from 1 to 1000")

  const params = new URLSearchParams({
    pageNumber: String(page),
    pageSize: String(pageSize),
    pagingInHeader: "false",
    format: "json",
  })
  const dims: [string, string | undefined][] = [
    ["variants", q.variant],
    ["sexes", q.sex],
    ["categories", q.category],
  ]
  for (const [name, value] of dims) {
    if (value === undefined || value.trim() === "") continue
    const v = value.trim()
    if (!/^[A-Za-z0-9 _.,-]{1,120}$/.test(v)) {
      throw new WppError(`${name} contains unsupported characters (letters, digits, spaces, commas, dots, dashes and underscores only)`)
    }
    params.set(name, v)
  }

  const url = `${BASE}/data/indicators/${q.indicators}/locations/${q.locations}/start/${q.startYear}/end/${q.endYear}?${params.toString()}`
  const body = await request(url, true)
  const rows = Array.isArray(body) ? body : isRecord(body) && Array.isArray(body.data) ? body.data : null
  if (!rows) throw new WppError("UN Population API returned an unexpected data response")
  const meta = isRecord(body) ? body : {}
  const lines = rows.map(formatObservation).filter((l): l is string => Boolean(l))
  if (lines.length === 0) {
    return `UN WPP — no observations for indicators ${q.indicators}, locations ${q.locations}, years ${q.startYear}–${q.endYear}. Check IDs with list_indicators and list_locations, or widen the year range.`
  }
  const total = num(meta.total) ?? rows.length
  const pages = num(meta.pages)
  const pageNumber = num(meta.pageNumber) ?? page
  const more = meta.nextPage ? " — more pages available (raise page)" : ""
  const head = `UN WPP — ${total} observation(s)${pages ? `, page ${pageNumber} of ${pages}` : ""}${more}`
  return limitText(`${head}\n${lines.join("\n")}`)
}
