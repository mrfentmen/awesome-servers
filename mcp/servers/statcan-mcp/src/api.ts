/**
 * Statistics Canada Web Data Service (WDS) REST API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Docs: https://www.statcan.gc.ca/en/developers/wds
 * Base: https://www150.statcan.gc.ca/t1/wds/rest
 *
 * Endpoints used:
 *   GET  /getAllCubesListLite
 *   POST /getCubeMetadata
 *   POST /getDataFromVectorsAndLatestNPeriods
 */
const BASE = "https://www150.statcan.gc.ca/t1/wds/rest"
const UA = "awesome-servers-mcp/1.0 (statcan-mcp)"
const MAX_TEXT = 18000

export class StatCanError extends Error {}

interface CubeLite {
  productId?: number
  cansimId?: string
  cubeTitleEn?: string
  cubeTitleFr?: string
  cubeStartDate?: string
  cubeEndDate?: string
  releaseTime?: string
  archived?: string
  frequencyCode?: number
}

interface CubeMember {
  memberId?: number
  memberNameEn?: string
  memberNameFr?: string
}

interface CubeDimension {
  dimensionNameEn?: string
  dimensionNameFr?: string
  dimensionPositionId?: number
  member?: CubeMember[]
}

interface CubeMetadata {
  productId?: number
  cansimId?: string
  cubeTitleEn?: string
  cubeTitleFr?: string
  cubeStartDate?: string
  cubeEndDate?: string
  frequencyCode?: number
  nbSeriesCube?: number
  nbDatapointsCube?: number
  releaseTime?: string
  archiveStatusEn?: string
  dimension?: CubeDimension[]
  footnote?: unknown
  correctionFootnote?: unknown
}

interface MetaResponseItem {
  status?: string
  object?: CubeMetadata | null
}

interface VectorDataPoint {
  refPer?: string
  value?: number | null
  releaseTime?: string
}

interface VectorObject {
  productId?: number
  vectorId?: number
  vectorDataPoint?: VectorDataPoint[]
}

interface VectorResponseItem {
  status?: string
  object?: VectorObject | null
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function request<T>(url: string, init?: { method?: string; body?: string }): Promise<T> {
  const key = `${init?.method ?? "GET"} ${url}${init?.body ? ` ${init.body}` : ""}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit as T
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45000)
  try {
    const res = await fetch(url, {
      method: init?.method ?? "GET",
      body: init?.body,
      signal: ctrl.signal,
      headers: {
        accept: "application/json",
        "user-agent": UA,
        ...(init?.body ? { "content-type": "application/json" } : {}),
      },
    })
    const text = await res.text()
    if (!res.ok) throw new StatCanError(`StatCan responded HTTP ${res.status}`)
    let data: T
    try {
      data = JSON.parse(text) as T
    } catch {
      throw new StatCanError("StatCan returned invalid JSON")
    }
    cache.set(key, data)
    return data
  } catch (e) {
    if (e instanceof StatCanError) throw e
    if ((e as Error).name === "AbortError") throw new StatCanError("StatCan request timed out")
    throw new StatCanError(`StatCan request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function yearOf(date?: string): string {
  return typeof date === "string" && date.length >= 4 ? date.slice(0, 4) : "?"
}

function dayOf(date?: string): string {
  return typeof date === "string" && date.length >= 10 ? date.slice(0, 10) : "n/a"
}

function shorten(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

async function loadCubes(): Promise<CubeLite[]> {
  const data = await request<unknown>(`${BASE}/getAllCubesListLite`)
  if (!Array.isArray(data) || !data.length) throw new StatCanError("StatCan returned invalid cube list")
  return data as CubeLite[]
}

export async function searchCubes(opts: { query: string; limit?: number }): Promise<string> {
  const queryRaw = (opts.query ?? "").trim()
  if (!queryRaw) throw new StatCanError("query must not be empty")
  if (queryRaw.length > 100) throw new StatCanError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new StatCanError("limit must be an integer between 1 and 100")
  const q = queryRaw.toLowerCase()
  const all = await loadCubes()
  const matched = all
    .filter((c) => {
      if (c.productId === undefined) return false
      const hay = `${c.productId} ${c.cansimId ?? ""} ${c.cubeTitleEn ?? ""} ${c.cubeTitleFr ?? ""}`.toLowerCase()
      return hay.includes(q)
    })
    .sort((a, b) => (b.releaseTime ?? "").localeCompare(a.releaseTime ?? ""))
  if (!matched.length) {
    return `No StatCan cubes match "${queryRaw}". Try fewer words, for example "consumer price" or "population".`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `StatCan cubes — ${matched.length} match${matched.length === 1 ? "" : "es"} of ${all.length}${matched.length > shown.length ? `, showing ${shown.length}` : ""}`,
    "",
  ]
  for (const c of shown) {
    const archived = c.archived === "1" ? " [archived]" : ""
    lines.push(
      `${c.productId} — ${c.cansimId ?? "?"} — ${shorten(c.cubeTitleEn ?? "(no English title)", 150)} — ${yearOf(c.cubeStartDate)}–${yearOf(c.cubeEndDate)} — released ${dayOf(c.releaseTime)}${archived}`
    )
  }
  lines.push("", "Call get_cube_metadata with a product_id to see dimensions; call get_series_data with vector ids to fetch values.")
  return cap(lines.join("\n"))
}

export async function getCubeMetadata(opts: { product_id: number }): Promise<string> {
  const pid = opts.product_id
  if (!Number.isInteger(pid) || pid < 1 || pid > 99999999) throw new StatCanError("product_id must be a positive integer like 18100004")
  const data = await request<unknown>(`${BASE}/getCubeMetadata`, { method: "POST", body: JSON.stringify([{ productId: pid }]) })
  if (!Array.isArray(data) || !data.length) throw new StatCanError("StatCan returned invalid cube metadata")
  const first = data[0] as MetaResponseItem
  if (!first || first.status !== "SUCCESS" || !first.object || typeof first.object !== "object") {
    throw new StatCanError(`StatCan returned no metadata for product ${pid} (status ${first?.status ?? "unknown"})`)
  }
  const m = first.object
  const dims = Array.isArray(m.dimension) ? m.dimension : []
  const lines = [`# ${m.productId ?? pid} — ${m.cubeTitleEn ?? "(no English title)"}`]
  lines.push(`CANSIM ID: ${m.cansimId ?? "n/a"}`)
  lines.push(`Period: ${dayOf(m.cubeStartDate)} to ${dayOf(m.cubeEndDate)} · Frequency code: ${m.frequencyCode ?? "?"}`)
  lines.push(`Released: ${m.releaseTime ?? "n/a"}${m.archiveStatusEn ? ` · Archive status: ${m.archiveStatusEn}` : ""}`)
  if (m.nbSeriesCube !== undefined || m.nbDatapointsCube !== undefined) {
    lines.push(`Series: ${m.nbSeriesCube ?? "?"} · Data points: ${m.nbDatapointsCube ?? "?"}`)
  }
  lines.push("", `Dimensions (${dims.length}):`)
  dims.forEach((d, i) => {
    const members = Array.isArray(d.member) ? d.member : []
    const label = d.dimensionNameEn ?? d.dimensionNameFr ?? "Dimension"
    lines.push(`${i + 1}. ${label} (${members.length} member${members.length === 1 ? "" : "s"})`)
    if (members.length) {
      const shown = members
        .slice(0, 20)
        .map((mem) => `${mem.memberId ?? "?"}=${shorten(mem.memberNameEn ?? mem.memberNameFr ?? "?", 60)}`)
        .join("; ")
      lines.push(`   ${shown}${members.length > 20 ? `; … +${members.length - 20} more` : ""}`)
    }
  })
  lines.push("", "Use get_series_data with a StatCan vector id (from StatCan table downloads or WDS) to fetch values.")
  return cap(lines.join("\n"))
}

export async function getSeriesData(opts: { vector_ids: number[]; latest_n?: number }): Promise<string> {
  const ids = opts.vector_ids
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 10) throw new StatCanError("vector_ids must contain 1 to 10 vector ids")
  for (const id of ids) {
    if (!Number.isInteger(id) || id < 1 || id > 999999999) throw new StatCanError("each vector id must be a positive integer")
  }
  const latestN = opts.latest_n ?? 12
  if (!Number.isInteger(latestN) || latestN < 1 || latestN > 120) throw new StatCanError("latest_n must be an integer between 1 and 120")
  const body = JSON.stringify(ids.map((vectorId) => ({ vectorId, latestN })))
  const data = await request<unknown>(`${BASE}/getDataFromVectorsAndLatestNPeriods`, { method: "POST", body })
  if (!Array.isArray(data) || data.length !== ids.length) throw new StatCanError("StatCan returned invalid vector data")
  const blocks: string[] = []
  for (let i = 0; i < ids.length; i++) {
    const item = data[i] as VectorResponseItem
    if (!item || item.status !== "SUCCESS" || !item.object || typeof item.object !== "object") {
      throw new StatCanError(`StatCan returned ${item?.status ?? "invalid data"} for vector ${ids[i]}`)
    }
    const obj = item.object
    const points = Array.isArray(obj.vectorDataPoint) ? obj.vectorDataPoint : []
    const lines = [`Vector ${obj.vectorId ?? ids[i]} (cube ${obj.productId ?? "?"}) — ${points.length} point${points.length === 1 ? "" : "s"}`]
    for (const p of points) {
      const value = typeof p.value === "number" && Number.isFinite(p.value) ? String(p.value) : "n/a"
      lines.push(`- ${p.refPer ?? "?"}: ${value}${p.releaseTime ? ` (released ${p.releaseTime})` : ""}`)
    }
    blocks.push(lines.join("\n"))
  }
  return cap(blocks.join("\n\n"))
}
