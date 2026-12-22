/**
 * US college data — Department of Education College Scorecard API.
 *
 * Source: https://api.data.gov/ed/collegescorecard/v1/schools.json
 *
 * Keyless: uses the public data.gov demo key (DEMO_KEY) by default.
 * Set SCORECARD_API_KEY to your own free data.gov key for a higher rate limit.
 */
const BASE = "https://api.data.gov/ed/collegescorecard/v1/schools.json"
const UA = "awesome-servers-mcp/1.0 (college-scorecard-mcp)"
const MAX_TEXT = 18000

export class ScorecardError extends Error {}

const FIELDS = [
  "id",
  "school.name",
  "school.city",
  "school.state",
  "school.zip",
  "school.school_url",
  "school.ownership",
  "school.main_campus",
  "latest.student.size",
  "latest.admissions.admission_rate.overall",
  "latest.cost.tuition.in_state",
  "latest.cost.tuition.out_of_state",
  "latest.earnings.10_yrs_after_entry.median",
  "latest.completion.rate_suppressed.overall",
].join(",")

const OWNERSHIP: Record<number, string> = { 1: "Public", 2: "Private nonprofit", 3: "Private for-profit" }

interface School {
  id?: number
  "school.name"?: string
  "school.city"?: string
  "school.state"?: string
  "school.zip"?: string
  "school.school_url"?: string
  "school.ownership"?: number
  "school.main_campus"?: number
  "latest.student.size"?: number
  "latest.admissions.admission_rate.overall"?: number
  "latest.cost.tuition.in_state"?: number
  "latest.cost.tuition.out_of_state"?: number
  "latest.earnings.10_yrs_after_entry.median"?: number
  "latest.completion.rate_suppressed.overall"?: number
}

interface ScorecardResponse {
  metadata?: { page?: number; per_page?: number; total?: number }
  results?: School[]
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function apiKey(): string {
  return process.env.SCORECARD_API_KEY?.trim() || "DEMO_KEY"
}

async function request(params: URLSearchParams): Promise<ScorecardResponse> {
  const url = new URL(BASE)
  url.searchParams.set("api_key", apiKey())
  url.searchParams.set("fields", FIELDS)
  for (const [k, v] of params) url.searchParams.set(k, v)
  const key = `scorecard:${url.searchParams.toString()}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit as ScorecardResponse
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) throw new ScorecardError(`College Scorecard responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new ScorecardError("College Scorecard returned invalid JSON")
    }
    if (!data || typeof data !== "object" || !Array.isArray((data as ScorecardResponse).results)) {
      throw new ScorecardError("College Scorecard returned an unexpected reply")
    }
    cache.set(key, data)
    return data as ScorecardResponse
  } catch (e) {
    if (e instanceof ScorecardError) throw e
    if ((e as Error).name === "AbortError") throw new ScorecardError("College Scorecard request timed out")
    throw new ScorecardError(`College Scorecard request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; narrow the search or lower the limit]`
}

const fmtInt = (n: number | undefined): string => (typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("en-US") : "n/a")
const fmtPct = (n: number | undefined): string => (typeof n === "number" && Number.isFinite(n) ? `${(n * 100 + 1e-9).toFixed(1)}%` : "n/a")
const fmtUsd = (n: number | undefined): string => (typeof n === "number" && Number.isFinite(n) ? `$${Math.round(n).toLocaleString("en-US")}` : "n/a")

function schoolLine(s: School): string {
  const own = typeof s["school.ownership"] === "number" ? OWNERSHIP[s["school.ownership"]] ?? `type ${s["school.ownership"]}` : "type n/a"
  const loc = [s["school.city"], s["school.state"]].filter(Boolean).join(", ")
  return `${s.id} — ${s["school.name"] ?? "?"} — ${loc || "location n/a"} — ${own} — ${fmtInt(s["latest.student.size"])} students — admit ${fmtPct(s["latest.admissions.admission_rate.overall"])}`
}

function validateId(id: number): number {
  if (!Number.isInteger(id) || id < 1 || id > 9999999) throw new ScorecardError("school id must be a positive integer")
  return id
}

const ALLOWED = new Set(["school.name", "school.state", "school.ownership"])

async function fetchAll(params: Record<string, string>, limit: number): Promise<ScorecardResponse> {
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (!ALLOWED.has(k)) throw new ScorecardError(`unsupported filter ${k}`)
    search.set(k, v)
  }
  search.set("per_page", String(limit))
  return request(search)
}

export async function searchSchools(opts: { name?: string; state?: string; ownership?: number; page?: number; limit?: number }): Promise<string> {
  const name = (opts.name ?? "").trim()
  const state = (opts.state ?? "").trim().toUpperCase()
  const page = opts.page ?? 0
  const limit = opts.limit ?? 10
  if (name.length > 100) throw new ScorecardError("name must be 100 characters or fewer")
  if (state && !/^[A-Z]{2}$/.test(state)) throw new ScorecardError("state must be a two-letter US state code, e.g. RI")
  if (opts.ownership !== undefined && ![1, 2, 3].includes(opts.ownership)) {
    throw new ScorecardError("ownership must be 1 (public), 2 (private nonprofit) or 3 (private for-profit)")
  }
  if (!Number.isInteger(page) || page < 0) throw new ScorecardError("page must be a non-negative integer")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new ScorecardError("limit must be an integer between 1 and 50")
  if (!name && !state && opts.ownership === undefined) {
    throw new ScorecardError("give at least one filter: name, state or ownership")
  }
  const params: Record<string, string> = {}
  if (name) params["school.name"] = name
  if (state) params["school.state"] = state
  if (opts.ownership !== undefined) params["school.ownership"] = String(opts.ownership)
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) search.set(k, v)
  search.set("per_page", String(limit))
  search.set("page", String(page))
  const data = await request(search)
  const results = data.results ?? []
  const total = data.metadata?.total ?? results.length
  const filters = [name ? `name "${name}"` : "", state ? `state ${state}` : "", opts.ownership !== undefined ? OWNERSHIP[opts.ownership] : ""]
    .filter(Boolean)
    .join(", ")
  if (!results.length) return `No schools match ${filters}.`
  const lines = [`College Scorecard — ${total} school${total === 1 ? "" : "s"} match ${filters}${total > results.length ? ` (showing ${page * limit + 1}–${page * limit + results.length})` : ""}`, ""]
  for (const s of results) lines.push(schoolLine(s))
  lines.push("", "Use get_school with an id (the number first on each line) for full details, or compare_schools with 2–5 ids.")
  return cap(lines.join("\n"))
}

export async function getSchool(opts: { id: number }): Promise<string> {
  const id = validateId(opts.id)
  const search = new URLSearchParams()
  search.set("id", String(id))
  search.set("per_page", "1")
  const data = await request(search)
  const s = data.results?.[0]
  if (!s) throw new ScorecardError(`school id ${id} not found in College Scorecard`)
  const own = typeof s["school.ownership"] === "number" ? OWNERSHIP[s["school.ownership"]] ?? `type ${s["school.ownership"]}` : "n/a"
  const url = s["school.school_url"] ? (/^https?:\/\//i.test(s["school.school_url"]) ? s["school.school_url"] : `https://${s["school.school_url"]}`) : undefined
  const lines = [
    `# ${s["school.name"] ?? "School"} (id ${id})`,
    `Location: ${[s["school.city"], s["school.state"], s["school.zip"]].filter(Boolean).join(", ") || "n/a"}`,
    `Ownership: ${own}${s["school.main_campus"] === 1 ? " · main campus" : ""}`,
    url ? `Website: ${url}` : "",
    "",
    "## Students and admissions",
    `Undergraduate size: ${fmtInt(s["latest.student.size"])}`,
    `Admission rate: ${fmtPct(s["latest.admissions.admission_rate.overall"])}`,
    "",
    "## Cost (in-state / out-of-state tuition)",
    `Tuition: ${fmtUsd(s["latest.cost.tuition.in_state"])} / ${fmtUsd(s["latest.cost.tuition.out_of_state"])}`,
    "",
    "## Outcomes",
    `Median earnings 10 years after entry: ${fmtUsd(s["latest.earnings.10_yrs_after_entry.median"])}`,
    `Completion rate: ${fmtPct(s["latest.completion.rate_suppressed.overall"])}`,
    "",
    `Source: https://collegescorecard.ed.gov/school/?id=${id}`,
  ].filter((line, i, arr) => line !== "" || (i > 0 && arr[i - 1] !== ""))
  return cap(lines.join("\n"))
}

export async function compareSchools(opts: { ids: number[] }): Promise<string> {
  const ids = opts.ids
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > 5) throw new ScorecardError("ids must contain 2 to 5 school ids")
  const unique = [...new Set(ids.map(validateId))]
  if (unique.length < 2) throw new ScorecardError("ids must contain at least 2 different school ids")
  const rows: School[] = []
  for (const id of unique) {
    const search = new URLSearchParams()
    search.set("id", String(id))
    search.set("per_page", "1")
    const data = await request(search)
    const school = data.results?.[0]
    if (!school) throw new ScorecardError(`school id ${id} not found in College Scorecard`)
    rows.push(school)
  }
  const lines = [`College Scorecard comparison — ${rows.length} schools`, ""]
  for (const s of rows) {
    const own = typeof s["school.ownership"] === "number" ? OWNERSHIP[s["school.ownership"]] ?? "n/a" : "n/a"
    lines.push(
      `## ${s["school.name"] ?? "School"} (id ${s.id})`,
      `${[s["school.city"], s["school.state"]].filter(Boolean).join(", ")} · ${own}`,
      `Students: ${fmtInt(s["latest.student.size"])} · Admission rate: ${fmtPct(s["latest.admissions.admission_rate.overall"])} · Completion rate: ${fmtPct(s["latest.completion.rate_suppressed.overall"])}`,
      `Tuition in-state: ${fmtUsd(s["latest.cost.tuition.in_state"])} · out-of-state: ${fmtUsd(s["latest.cost.tuition.out_of_state"])}`,
      `Median earnings 10 years after entry: ${fmtUsd(s["latest.earnings.10_yrs_after_entry.median"])}`,
      ""
    )
  }
  return cap(lines.join("\n").trimEnd())
}
