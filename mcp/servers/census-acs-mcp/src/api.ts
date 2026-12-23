/**
 * US Census Bureau — American Community Survey (ACS 5-year detailed tables).
 * https://api.census.gov/data/2023/acs/acs5
 *
 * Variables metadata (variables.json) is keyless. Data queries need a free
 * CENSUS_API_KEY: without a key or with a bad key Census redirects to
 * missing_key.html / invalid_key.html instead of answering JSON.
 */
const UA = "awesome-servers-mcp/1.0 (census-acs-mcp)"
const BASE = "https://api.census.gov/data"
const MAX_TEXT = 18000
const CACHE_TTL_MS = 10 * 60 * 1000
const KEY_SIGNUP = "https://api.census.gov/data/key_signup.html"
const MAX_VARIABLES = 50
const MIN_YEAR = 2009
const MAX_YEAR = 2025
const GEO_CLAUSE = /^[a-z][a-z0-9_ ]{0,30}:[0-9A-Za-z*]{1,12}$/
const PROFILE_VARS = ["NAME", "B01001_001E", "B19013_001E", "B25001_001E", "B25077_001E", "B01002_001E"]

export class CensusError extends Error {}

interface VarInfo {
  label: string
  concept: string
  predicateType: string
  group: string
}

interface VariablesCache {
  year: number
  fetchedAt: number
  variables: Map<string, VarInfo>
}

let cache: VariablesCache | null = null

/** Drop the in-memory variables.json cache (used by tests). */
export function resetCache(): void {
  cache = null
}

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
  if (!k) throw new CensusError(`CENSUS_API_KEY is not set. Get a free key at ${KEY_SIGNUP}`)
  return k
}

function validateYear(year: number): void {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    throw new CensusError(`year must be an integer from ${MIN_YEAR} to ${MAX_YEAR}`)
  }
}

async function getVariables(year: number): Promise<Map<string, VarInfo>> {
  validateYear(year)
  if (cache && cache.year === year && Date.now() - cache.fetchedAt < CACHE_TTL_MS) return cache.variables
  const url = `${BASE}/${year}/acs/acs5/variables.json`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(60000),
    })
  } catch (e) {
    throw new CensusError(`Census request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) {
    throw new CensusError(`Census responded HTTP ${res.status} for ${year} ACS variables (is ${year} an available ACS 5-year year?)`)
  }
  const body = await res.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    throw new CensusError("Census returned invalid JSON for ACS variables")
  }
  if (!isRecord(parsed) || !isRecord(parsed.variables)) {
    throw new CensusError("Census returned an unexpected ACS variables response")
  }
  const variables = new Map<string, VarInfo>()
  for (const [code, value] of Object.entries(parsed.variables)) {
    if (!isRecord(value)) continue
    variables.set(code, {
      label: text(value.label) ?? "",
      concept: text(value.concept) ?? "",
      predicateType: text(value.predicateType) ?? "",
      group: text(value.group) ?? "",
    })
  }
  if (variables.size === 0) throw new CensusError("Census returned no ACS variables")
  cache = { year, fetchedAt: Date.now(), variables }
  return variables
}

export function cleanLabel(label: string): string {
  return label
    .replace(/^Estimate!!/, "")
    .split("!!")
    .map((part) => part.replace(/:$/, "").trim())
    .filter(Boolean)
    .join(" / ")
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}

function varTitle(info: VarInfo): string {
  const label = cleanLabel(info.label)
  const concept = info.concept.trim()
  if (!label) return concept
  if (!concept || norm(label) === norm(concept)) return concept || label
  if (norm(concept).includes(norm(label)) || norm(label).includes(norm(concept))) {
    return label.length >= concept.length ? label : concept
  }
  return `${concept} — ${label}`
}

export async function listVariables(query?: string, limit = 25, year = 2023): Promise<string> {
  const vars = await getVariables(year)
  const q = query?.trim()
  const ql = q?.toLowerCase()
  const hits: [string, VarInfo][] = []
  for (const [code, info] of vars) {
    if (
      !ql ||
      code.toLowerCase().includes(ql) ||
      info.label.toLowerCase().includes(ql) ||
      info.concept.toLowerCase().includes(ql)
    ) {
      hits.push([code, info])
    }
  }
  if (hits.length === 0) throw new CensusError(`No ACS ${year} variables match "${q}"`)
  hits.sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))
  const shown = hits.slice(0, limit)
  const lines = shown.map(([code, info]) => {
    const title = varTitle(info)
    return `- ${code}: ${title || "(no label)"}${info.predicateType ? ` [${info.predicateType}]` : ""}`
  })
  const head = `US Census ACS 5-year ${year} — variables (showing ${shown.length} of ${hits.length}${q ? ` matching "${q}"` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export function validateGeoClause(clause: string, label: string): string {
  const c = clause.trim()
  if (!GEO_CLAUSE.test(c)) {
    throw new CensusError(`${label} must look like "state:*", "county:*", "state:06" or "us:*" (Census API geography clause)`)
  }
  return c
}

function validateInClause(clause: string): string {
  const parts = clause.split(",").map((p) => p.trim()).filter(Boolean)
  if (parts.length === 0) throw new CensusError('in must look like "state:06" (or several comma-separated clauses)')
  return parts.map((p) => validateGeoClause(p, "in")).join(",")
}

async function requestRows(year: number, variables: string[], forClause: string, inClause?: string): Promise<string[][]> {
  const key = getKey()
  validateYear(year)
  const params = new URLSearchParams({ get: variables.join(","), for: forClause, key })
  if (inClause) params.set("in", inClause)
  const url = `${BASE}/${year}/acs/acs5?${params.toString()}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(60000),
    })
  } catch (e) {
    throw new CensusError(`Census request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location") ?? ""
    if (loc.includes("missing_key")) {
      throw new CensusError(`Census API requires an API key. Get a free key at ${KEY_SIGNUP} and set CENSUS_API_KEY.`)
    }
    if (loc.includes("invalid_key")) {
      throw new CensusError(`Census API rejected CENSUS_API_KEY (invalid key). Check the key or get a free one at ${KEY_SIGNUP}.`)
    }
    throw new CensusError(`Census API redirected (HTTP ${res.status}) to ${loc || "an unknown location"}`)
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
    throw new CensusError(`Census API responded HTTP ${res.status}${detail ? `: ${detail.slice(0, 240)}` : ""}`)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    if (/missing key/i.test(body)) {
      throw new CensusError(`Census API requires an API key. Get a free key at ${KEY_SIGNUP} and set CENSUS_API_KEY.`)
    }
    throw new CensusError(
      `Census API returned a non-JSON response (check variable names, year and geography): ${body.replace(/\s+/g, " ").trim().slice(0, 200)}`
    )
  }
  if (isRecord(parsed)) {
    const err = text(parsed.error) ?? text(parsed.message)
    if (err) throw new CensusError(`Census API error: ${err}`)
  }
  if (!Array.isArray(parsed) || parsed.length === 0) throw new CensusError("Census API returned no rows")
  return parsed.map((row) => (Array.isArray(row) ? row.map((c) => (c === null || c === undefined ? "" : String(c))) : [String(row)]))
}

export interface AcsQuery {
  variables: string[]
  forClause: string
  inClause?: string
  year?: number
  limit?: number
}

export async function getAcsData(q: AcsQuery): Promise<string> {
  const year = q.year ?? 2023
  const vars = q.variables.map((v) => v.trim()).filter(Boolean)
  if (vars.length === 0) throw new CensusError("variables must list at least one ACS variable code, e.g. NAME, B01001_001E")
  if (vars.length > MAX_VARIABLES) throw new CensusError(`variables accepts at most ${MAX_VARIABLES} codes per request (Census limit is 50)`)
  for (const v of vars) {
    if (!/^[A-Za-z][A-Za-z0-9_]{1,29}$/.test(v)) throw new CensusError(`Invalid variable code "${v}" (e.g. NAME or B01001_001E)`)
  }
  const forClause = validateGeoClause(q.forClause, "for")
  const inClause = q.inClause?.trim() ? validateInClause(q.inClause) : undefined
  const limit = q.limit ?? 100
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new CensusError("limit must be an integer from 1 to 500")

  const rows = await requestRows(year, vars, forClause, inClause)
  const header = rows[0]
  const data = rows.slice(1)
  const head = `US Census ACS 5-year ${year} — ${data.length} row(s) for ${vars.join(",")} (for=${forClause}${inClause ? `, in=${inClause}` : ""})${data.length > limit ? `, showing first ${limit}` : ""}`
  if (data.length === 0) return `${head}: no rows returned.`
  const lines = [header.join(" | "), ...data.slice(0, limit).map((r) => header.map((_, i) => r[i] ?? "").join(" | "))]
  return limitText(`${head}\n${lines.join("\n")}`)
}

function formatEstimate(raw: string): string {
  if (raw === "") return "n/a"
  const n = Number(raw)
  if (Number.isFinite(n) && n <= -666666666) return "n/a"
  return raw
}

export async function stateProfile(stateFips: string, year = 2023): Promise<string> {
  const fips = stateFips.trim()
  if (!/^\d{2}$/.test(fips)) throw new CensusError('state_fips must be a two-digit FIPS code, e.g. "06" for California')
  const vars = await getVariables(year)
  const rows = await requestRows(year, PROFILE_VARS, `state:${fips}`)
  const header = rows[0]
  const row = rows[1]
  if (!row) throw new CensusError(`Census returned no profile row for state ${fips}`)
  const byCode = new Map<string, string>()
  header.forEach((h, i) => byCode.set(h, row[i] ?? ""))
  const name = byCode.get("NAME") || `state ${fips}`
  const lines = PROFILE_VARS.slice(1).map((code) => {
    const value = formatEstimate(byCode.get(code) ?? "")
    const info = vars.get(code)
    const title = info ? varTitle(info) : ""
    return `- ${code}: ${title || code} = ${value}`
  })
  return limitText(`US Census ACS 5-year ${year} — ${name} (state ${fips})\n${lines.join("\n")}`)
}
