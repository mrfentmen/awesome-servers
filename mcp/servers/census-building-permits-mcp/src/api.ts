/**
 * US Census Bureau — Economic Indicators Time Series (EITS): New Residential Construction (resconst).
 * Covers building permits, housing starts and housing completions at the US level.
 * https://api.census.gov/data/timeseries/eits/resconst
 *
 * Note: timeseries/eits/bps has no dataset metadata (HTTP 404) and is not in the EITS
 * catalog (timeseries/eits.json lists 21 programs, resconst among them). The Building
 * Permits series is published in resconst, so this server queries resconst.
 * Data queries need a free CENSUS_API_KEY (Census redirects to missing_key.html otherwise).
 */
const UA = "awesome-servers-mcp/1.0 (census-building-permits-mcp)"
const BASE = "https://api.census.gov/data/timeseries/eits/resconst"
const MAX_TEXT = 18000
const KEY_SIGNUP = "https://api.census.gov/data/key_signup.html"
const GET_COLS = "cell_value,data_type_code,time_slot_id,time_slot_name,program_code,seasonally_adj,error_data"

export class PermitsError extends Error {}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function text(v: unknown): string | undefined {
  if (typeof v === "string") {
    const s = v.trim()
    return s === "" ? undefined : s
  }
  return undefined
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export function getKey(): string {
  const k = process.env.CENSUS_API_KEY?.trim()
  if (!k) throw new PermitsError(`CENSUS_API_KEY is not set. Get a free key at ${KEY_SIGNUP}`)
  return k
}

export function validateTime(time: string): string {
  const t = time.trim()
  if (!/^(from\s+)?\d{4}(-[A-Za-z0-9]{1,4})?$/.test(t)) {
    throw new PermitsError('time must be a year (2024), a month or quarter (2024-01, 2024-Q1), or a range start like "from 2024-01"')
  }
  return t
}

async function requestRows(time: string, get: string): Promise<string[][]> {
  const key = getKey()
  const params = new URLSearchParams({ get, for: "us:*", time, key })
  const url = `${BASE}?${params.toString()}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(60000),
    })
  } catch (e) {
    throw new PermitsError(`Census request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location") ?? ""
    if (loc.includes("missing_key")) {
      throw new PermitsError(`Census API requires an API key. Get a free key at ${KEY_SIGNUP} and set CENSUS_API_KEY.`)
    }
    if (loc.includes("invalid_key")) {
      throw new PermitsError(`Census API rejected CENSUS_API_KEY (invalid key). Check the key or get a free one at ${KEY_SIGNUP}.`)
    }
    throw new PermitsError(`Census API redirected (HTTP ${res.status}) to ${loc || "an unknown location"}`)
  }
  const body = await res.text()
  if (!res.ok) {
    let detail = body.trim()
    try {
      const j: unknown = JSON.parse(body)
      if (isRecord(j)) detail = text(j.error) ?? text(j.message) ?? detail
      else if (Array.isArray(j)) detail = j.map(String).join(" ")
    } catch {
      // Keep the raw response text when it is not JSON.
    }
    throw new PermitsError(`Census API responded HTTP ${res.status}${detail ? `: ${detail.slice(0, 240)}` : ""}`)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    if (/missing key/i.test(body)) {
      throw new PermitsError(`Census API requires an API key. Get a free key at ${KEY_SIGNUP} and set CENSUS_API_KEY.`)
    }
    throw new PermitsError(
      `Census API returned a non-JSON response (check the time period): ${body.replace(/\s+/g, " ").trim().slice(0, 200)}`
    )
  }
  if (isRecord(parsed)) {
    const err = text(parsed.error) ?? text(parsed.message)
    if (err) throw new PermitsError(`Census API error: ${err}`)
  }
  if (!Array.isArray(parsed) || parsed.length === 0) throw new PermitsError(`Census EITS returned no rows for time ${time}`)
  return parsed.map((row) => (Array.isArray(row) ? row.map((c) => (c === null || c === undefined ? "" : String(c))) : [String(row)]))
}

function toObjects(rows: string[][]): Record<string, string>[] {
  const header = rows[0]
  return rows.slice(1).map((row) => {
    const o: Record<string, string> = {}
    header.forEach((h, i) => {
      o[h] = row[i] ?? ""
    })
    return o
  })
}

const CODE = /^[A-Za-z0-9_]{1,30}$/

export interface ConstructionQuery {
  time: string
  dataTypeCode?: string
  programCode?: string
  seasonallyAdj?: string
  limit?: number
}

export async function residentialConstruction(q: ConstructionQuery): Promise<string> {
  const time = validateTime(q.time)
  const dataTypeCode = q.dataTypeCode?.trim()
  if (dataTypeCode && !CODE.test(dataTypeCode)) throw new PermitsError("data_type_code must be letters, digits and underscores (max 30)")
  const programCode = q.programCode?.trim()
  if (programCode && !CODE.test(programCode)) throw new PermitsError("program_code must be letters, digits and underscores (max 30)")
  const seasonallyAdj = q.seasonallyAdj?.trim().toLowerCase()
  if (seasonallyAdj && seasonallyAdj !== "yes" && seasonallyAdj !== "no") throw new PermitsError('seasonally_adj must be "yes" or "no"')
  const limit = q.limit ?? 200
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) throw new PermitsError("limit must be an integer from 1 to 1000")

  const all = toObjects(await requestRows(time, GET_COLS))
  const filtered = all.filter((r) => {
    if (dataTypeCode && (r.data_type_code ?? "").toLowerCase() !== dataTypeCode.toLowerCase()) return false
    if (programCode && (r.program_code ?? "").toLowerCase() !== programCode.toLowerCase()) return false
    if (seasonallyAdj && (r.seasonally_adj ?? "").trim().toLowerCase() !== seasonallyAdj) return false
    return true
  })
  const shown = filtered.slice(0, limit)
  const filters = [
    dataTypeCode ? `, data_type_code=${dataTypeCode}` : "",
    programCode ? `, program_code=${programCode}` : "",
    seasonallyAdj ? `, seasonally_adj=${seasonallyAdj}` : "",
  ].join("")
  const count = shown.length === 0 ? "0" : shown.length < all.length ? `${shown.length} of ${all.length}` : `${shown.length}`
  const head = `US Census EITS New Residential Construction — ${count} row(s), time=${time}${filters}`
  if (shown.length === 0) {
    return `${head}: no rows. Use list_data_types with the same time to see available program_code / data_type_code values.`
  }
  const lines = shown.map((r) => {
    const slot = r.time_slot_name || r.time_slot_id || "?"
    const program = r.program_code || "?"
    const dtype = r.data_type_code || "?"
    const adj = r.seasonally_adj || "n/a"
    const err = r.error_data === "yes" ? ", error data" : ""
    return `- ${slot}: ${program} / ${dtype} [${adj}${err}] = ${r.cell_value || "n/a"}`
  })
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function listDataTypes(time: string, limit = 100): Promise<string> {
  const t = validateTime(time)
  if (!Number.isInteger(limit) || limit < 1 || limit > 300) throw new PermitsError("limit must be an integer from 1 to 300")
  const rows = toObjects(await requestRows(t, "data_type_code,program_code,seasonally_adj"))
  const seen = new Map<string, { program: string; dtype: string; adj: string }>()
  for (const r of rows) {
    const entry = {
      program: r.program_code ?? "",
      dtype: r.data_type_code ?? "",
      adj: (r.seasonally_adj ?? "").trim(),
    }
    seen.set(`${entry.program}\t${entry.dtype}\t${entry.adj}`, entry)
  }
  const all = [...seen.values()].sort(
    (a, b) => a.program.localeCompare(b.program) || a.dtype.localeCompare(b.dtype) || a.adj.localeCompare(b.adj)
  )
  const head = `US Census EITS New Residential Construction — codes for time=${t} (showing ${Math.min(all.length, limit)} of ${all.length})`
  if (all.length === 0) return `${head}: no rows returned for this time period.`
  const lines = all.slice(0, limit).map((e) => `- ${e.program || "?"} | ${e.dtype || "?"} | ${e.adj || "n/a"}`)
  return limitText(`${head}\n${lines.join("\n")}`)
}
