/**
 * data.gov.ie — Ireland's open data portal (CKAN API v3).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - API root: https://data.gov.ie/api/3/action/{action}
 *  - Actions used: package_search, package_show, organization_list, organization_show,
 *    resource_search, datastore_search, status_show
 */
const UA = "awesome-servers-mcp/1.0 (data-gov-ie-mcp)"
const BASE = "https://data.gov.ie/api/3/action"
const MAX_TEXT = 18000

export class DataGovIeError extends Error {}

type Json = Record<string, unknown>
type Param = [string, string]

async function ckan(action: string, params: Param[] = []): Promise<unknown> {
  const qs = new URLSearchParams()
  for (const [k, v] of params) qs.append(k, v)
  const url = `${BASE}/${action}${qs.size ? `?${qs.toString()}` : ""}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new DataGovIeError(`data.gov.ie request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (res.status === 404) throw new DataGovIeError("data.gov.ie found no record with that id (HTTP 404)")
  if (!res.ok) throw new DataGovIeError(`data.gov.ie responded HTTP ${res.status}`)
  const body = await res.text()
  let payload: unknown
  try {
    payload = JSON.parse(body)
  } catch {
    throw new DataGovIeError("data.gov.ie returned invalid JSON")
  }
  if (typeof payload !== "object" || payload === null) throw new DataGovIeError("data.gov.ie returned an unexpected response")
  const p = payload as Json
  if (p.success === false) {
    const err = p.error as Json | undefined
    const message = err && typeof err.message === "string" ? err.message : "request failed"
    throw new DataGovIeError(`data.gov.ie error: ${message}`)
  }
  return p.result
}

function str(v: unknown): string {
  if (typeof v === "number") return String(v)
  return typeof v === "string" ? v.trim() : ""
}

function squash(s: string): string {
  return s.replace(/\s+/g, " ").trim()
}

function stripHtml(s: string): string {
  return squash(
    s
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
  )
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkLimit(limit: number, max: number, label = "limit"): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > max) {
    throw new DataGovIeError(`${label} must be an integer from 1 to ${max}`)
  }
}

function checkId(input: string, label: string): string {
  const s = input.trim()
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,149}$/.test(s)) {
    throw new DataGovIeError(`${label} must be a dataset or organization name/id (letters, digits, . _ - :)`)
  }
  return s
}

function dateOnly(s: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s
}

function orgLabel(r: Json): string {
  const org = r.organization
  if (typeof org !== "object" || org === null) return ""
  const o = org as Json
  return str(o.title) || str(o.name)
}

function tagList(r: Json): string {
  if (!Array.isArray(r.tags)) return ""
  const tags = (r.tags as Json[]).map((t) => str(t && t.name)).filter(Boolean)
  if (tags.length === 0) return ""
  return tags.length > 8 ? `${tags.slice(0, 8).join(", ")}…` : tags.join(", ")
}

function formatList(r: Json): string {
  if (!Array.isArray(r.resources)) return ""
  const formats = new Set<string>()
  for (const res of r.resources as Json[]) {
    const f = str(res && res.format)
    if (f) formats.add(f.toUpperCase())
  }
  const list = [...formats]
  if (list.length === 0) return ""
  return list.length > 4 ? `${list.slice(0, 4).join(", ")}…` : list.join(", ")
}

export async function searchDatasets(
  query?: string,
  rows = 10,
  start = 0,
  organization?: string,
  format?: string,
  sort?: string
): Promise<string> {
  checkLimit(rows, 50, "rows")
  if (!Number.isInteger(start) || start < 0 || start > 100000) throw new DataGovIeError("start must be an integer from 0 to 100000")
  const params: Param[] = [
    ["rows", String(rows)],
    ["start", String(start)],
  ]
  const q = (query ?? "").trim()
  if (q) params.push(["q", q])
  if (organization && organization.trim()) params.push(["fq", `organization:${organization.trim()}`])
  if (format && format.trim()) params.push(["fq", `res_format:${format.trim()}`])
  if (sort && sort.trim()) {
    if (!/^[a-z_]{2,30} (asc|desc)$/i.test(sort.trim())) {
      throw new DataGovIeError('sort must look like "metadata_modified desc", "score desc" or "title asc"')
    }
    params.push(["sort", sort.trim()])
  }
  const result = (await ckan("package_search", params)) as Json
  const count = typeof result.count === "number" ? result.count : 0
  const results = Array.isArray(result.results) ? (result.results as Json[]) : []
  if (count === 0 || results.length === 0) {
    throw new DataGovIeError(q ? `No data.gov.ie dataset matches "${query}"` : "No data.gov.ie dataset matches the filters")
  }
  const lines = results.map((r) => {
    const org = orgLabel(r)
    const bits: string[] = []
    if (str(r.metadata_modified)) bits.push(`modified ${dateOnly(str(r.metadata_modified))}`)
    if (typeof r.num_resources === "number") bits.push(`resources ${r.num_resources}`)
    const formats = formatList(r)
    if (formats) bits.push(`formats ${formats}`)
    const tags = tagList(r)
    if (tags) bits.push(`tags ${tags}`)
    return `- ${str(r.name) || "?"} — ${str(r.title) || str(r.name) || "untitled"}${org ? ` [${org}]` : ""}${bits.length ? ` (${bits.join("; ")})` : ""}`
  })
  return limitText(
    `data.gov.ie — ${count} dataset${count === 1 ? "" : "s"} match${q ? ` "${query}"` : ""} (showing ${start + 1}–${start + results.length})\n${lines.join("\n")}`
  )
}

export async function getDataset(idOrName: string): Promise<string> {
  const id = checkId(idOrName, "id")
  const r = (await ckan("package_show", [["id", id]])) as Json
  const parts = [`data.gov.ie — dataset ${str(r.title) || str(r.name) || id} (${str(r.name) || id})`]
  if (str(r.id)) parts.push(`- id: ${str(r.id)}`)
  const org = orgLabel(r)
  if (org) parts.push(`- organization: ${org}${str((r.organization as Json | undefined)?.name) ? ` (${str((r.organization as Json).name)})` : ""}`)
  const license = str(r.license_title) || str(r.license_id)
  if (license) parts.push(`- license: ${license}`)
  if (str(r.frequency)) parts.push(`- frequency: ${str(r.frequency)}`)
  const dates = [
    str(r.metadata_modified) ? `modified ${dateOnly(str(r.metadata_modified))}` : "",
    str(r.metadata_created) ? `created ${dateOnly(str(r.metadata_created))}` : "",
  ].filter(Boolean)
  if (dates.length) parts.push(`- dates: ${dates.join(", ")}`)
  const tags = tagList(r)
  if (tags) parts.push(`- tags: ${tags}`)
  if (str(r.url)) parts.push(`- url: ${str(r.url)}`)
  const notes = stripHtml(str(r.notes))
  if (notes) parts.push(`- notes: ${notes.length > 400 ? `${notes.slice(0, 400)}…` : notes}`)
  const resources = Array.isArray(r.resources) ? (r.resources as Json[]) : []
  parts.push(`- resources (${resources.length}):`)
  for (const res of resources.slice(0, 30)) {
    const size = typeof res.size === "number" && res.size > 0 ? `; size ${res.size}` : ""
    parts.push(
      `  - ${str(res.name) || "unnamed"} [${str(res.format) || "n/a"}] (datastore: ${res.datastore_active === true ? "yes" : "no"}${size}): ${str(res.url) || "n/a"} (resource ${str(res.id) || "?"})`
    )
  }
  if (resources.length > 30) parts.push(`  … (${resources.length - 30} more resources)`)
  return limitText(parts.join("\n"))
}

export async function listOrganizations(query?: string, limit = 50): Promise<string> {
  checkLimit(limit, 200)
  const payload = await ckan("organization_list", [["all_fields", "true"]])
  if (!Array.isArray(payload)) throw new DataGovIeError("data.gov.ie returned an unexpected organization list")
  const rows = payload as Json[]
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) => `${str(r.name)} ${str(r.title)} ${str(r.description)}`.toLowerCase().includes(q))
    : rows
  if (list.length === 0) throw new DataGovIeError(`No data.gov.ie organization matches "${query}"`)
  const sorted = [...list].sort((a, b) => {
    const ca = typeof a.package_count === "number" ? a.package_count : 0
    const cb = typeof b.package_count === "number" ? b.package_count : 0
    return cb - ca || str(a.name).localeCompare(str(b.name))
  })
  const picked = sorted.slice(0, limit)
  const lines = picked.map((r) => {
    const title = str(r.title) || str(r.display_name)
    const count = typeof r.package_count === "number" ? r.package_count : "?"
    return `- ${str(r.name)}${title && title !== str(r.name) ? ` — ${title}` : ""} (datasets: ${count})`
  })
  return limitText(
    `data.gov.ie — ${list.length} organization${list.length === 1 ? "" : "s"}${q ? ` matching "${query}"` : ""}, sorted by dataset count (showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function getOrganization(idOrName: string): Promise<string> {
  const id = checkId(idOrName, "id")
  const r = (await ckan("organization_show", [["id", id]])) as Json
  const parts = [`data.gov.ie — organization ${str(r.title) || str(r.name) || id} (${str(r.name) || id})`]
  if (str(r.id)) parts.push(`- id: ${str(r.id)}`)
  if (typeof r.package_count === "number") parts.push(`- datasets: ${r.package_count}`)
  if (str(r.created)) parts.push(`- created: ${dateOnly(str(r.created))}`)
  if (str(r.email)) parts.push(`- email: ${str(r.email)}`)
  if (str(r.state)) parts.push(`- state: ${str(r.state)}`)
  const desc = stripHtml(str(r.description))
  if (desc) parts.push(`- description: ${desc.length > 400 ? `${desc.slice(0, 400)}…` : desc}`)
  return limitText(parts.join("\n"))
}

export async function searchResources(query: string, limit = 10): Promise<string> {
  const q = query.trim()
  if (!q) throw new DataGovIeError("query must not be empty")
  checkLimit(limit, 50)
  const ckanQuery = q.includes(":") ? q : `name:${q}`
  const result = (await ckan("resource_search", [
    ["query", ckanQuery],
    ["limit", String(limit)],
  ])) as Json
  const count = typeof result.count === "number" ? result.count : 0
  const results = Array.isArray(result.results) ? (result.results as Json[]) : []
  if (count === 0 || results.length === 0) throw new DataGovIeError(`No data.gov.ie resource matches "${query}"`)
  const lines = results.map(
    (r) =>
      `- ${str(r.name) || "unnamed"} [${str(r.format) || "n/a"}] (datastore: ${r.datastore_active === true ? "yes" : "no"}) — ${str(r.url) || "n/a"} (resource ${str(r.id) || "?"})`
  )
  return limitText(
    `data.gov.ie — ${count} resource${count === 1 ? "" : "s"} match "${query}" (showing ${results.length})\n${lines.join("\n")}`
  )
}

export async function datastoreQuery(
  resourceId: string,
  limit = 20,
  offset = 0,
  q?: string,
  fields?: string,
  sort?: string
): Promise<string> {
  const rid = resourceId.trim()
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(rid)) {
    throw new DataGovIeError("resource_id must be a CKAN resource UUID (find one with search_resources or get_dataset)")
  }
  checkLimit(limit, 100)
  if (!Number.isInteger(offset) || offset < 0 || offset > 1000000) throw new DataGovIeError("offset must be an integer from 0 to 1000000")
  const params: Param[] = [
    ["resource_id", rid],
    ["limit", String(limit)],
    ["offset", String(offset)],
  ]
  if (q && q.trim()) params.push(["q", q.trim()])
  if (fields && fields.trim()) {
    if (!/^[A-Za-z0-9_ ,.-]{1,300}$/.test(fields.trim())) throw new DataGovIeError("fields must be a comma-separated list of column names")
    params.push(["fields", fields.trim()])
  }
  if (sort && sort.trim()) {
    if (!/^[A-Za-z0-9_ ,.-]{1,200}$/.test(sort.trim())) throw new DataGovIeError("sort must be a column name with optional asc/desc")
    params.push(["sort", sort.trim()])
  }
  const result = (await ckan("datastore_search", params)) as Json
  const total = typeof result.total === "number" ? result.total : 0
  if (total === 0) return `data.gov.ie — datastore resource ${rid} has no rows`
  const fieldDefs = Array.isArray(result.fields) ? (result.fields as Json[]) : []
  const names = fieldDefs.map((f) => str(f && f.id)).filter(Boolean)
  const records = Array.isArray(result.records) ? (result.records as Json[]) : []
  const parts = [
    `data.gov.ie — datastore rows for resource ${rid} (total ${total}, showing ${offset + 1}–${offset + records.length})`,
    names.length ? `fields: ${names.join(", ")}` : "",
  ].filter(Boolean)
  if (records.length === 0) parts.push("(no rows on this page)")
  for (const rec of records) {
    const cells = Object.entries(rec).map(([k, v]) => {
      const value = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "")
      return `${k}=${value.length > 60 ? `${value.slice(0, 60)}…` : value}`
    })
    parts.push(`- ${cells.join(", ")}`)
  }
  return limitText(parts.join("\n"))
}

export async function portalStatus(): Promise<string> {
  const status = (await ckan("status_show")) as Json
  const search = (await ckan("package_search", [["rows", "0"]])) as Json
  const parts = [`data.gov.ie — portal status`]
  if (str(status.site_title)) parts.push(`- title: ${str(status.site_title)}`)
  if (str(status.site_description)) parts.push(`- description: ${str(status.site_description)}`)
  if (str(status.site_url)) parts.push(`- site URL: ${str(status.site_url)}`)
  if (str(status.locale_default)) parts.push(`- default locale: ${str(status.locale_default)}`)
  if (typeof search.count === "number") parts.push(`- datasets: ${search.count}`)
  if (Array.isArray(status.extensions)) {
    const ext = (status.extensions as unknown[]).map(str).filter(Boolean)
    if (ext.length) parts.push(`- extensions (${ext.length}): ${ext.slice(0, 12).join(", ")}${ext.length > 12 ? "…" : ""}`)
  }
  return limitText(parts.join("\n"))
}
