/**
 * Element 84 Earth Search — STAC API v1 (AWS open data).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Docs: https://earth-search.aws.element84.com/v1
 * Collections: Sentinel-2 L2A/L1C, Sentinel-1 GRD, Landsat C2 L2, NAIP, Copernicus DEM.
 */
const BASE = "https://earth-search.aws.element84.com/v1"
const UA = "awesome-servers-mcp/1.0 (earth-search-mcp)"
const MAX_TEXT = 18000

export class EarthSearchError extends Error {}

interface StacCollection {
  id?: string
  title?: string
  description?: string
  extent?: {
    spatial?: { bbox?: number[][] }
    temporal?: { interval?: Array<Array<string | null>> }
  }
}

interface StacAsset {
  title?: string
  type?: string
  href?: string
  roles?: string[]
}

interface StacFeature {
  id?: string
  collection?: string
  bbox?: number[]
  properties?: Record<string, unknown>
  assets?: Record<string, StacAsset>
  links?: Array<{ rel?: string; href?: string }>
}

interface SearchResponse {
  features?: StacFeature[]
  numberMatched?: number
  numberReturned?: number
  context?: { matched?: number; returned?: number }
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
    if (!res.ok) {
      let detail = ""
      try {
        const body = (await res.json()) as { description?: string; message?: string }
        detail = body.description ?? body.message ?? ""
      } catch {
        // Keep the status-only message if the error body is not JSON.
      }
      throw new EarthSearchError(`Earth Search responded HTTP ${res.status}${detail ? `: ${detail}` : ""}`)
    }
    const data = (await res.json()) as T
    cache.set(key, data)
    return data
  } catch (e) {
    if (e instanceof EarthSearchError) throw e
    if ((e as Error).name === "AbortError") throw new EarthSearchError("Earth Search request timed out")
    throw new EarthSearchError(`Earth Search request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

function validateCollection(raw: string): string {
  const id = (raw ?? "").trim()
  if (!id) throw new EarthSearchError("collection must not be empty")
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) {
    throw new EarthSearchError("collection must be a lowercase slug like sentinel-2-l2a or landsat-c2-l2")
  }
  return id
}

function checkLon(value: number, name: string): number {
  if (!Number.isFinite(value) || value < -180 || value > 180) throw new EarthSearchError(`${name} must be between -180 and 180`)
  return value
}

function checkLat(value: number, name: string): number {
  if (!Number.isFinite(value) || value < -90 || value > 90) throw new EarthSearchError(`${name} must be between -90 and 90`)
  return value
}

function checkDate(value: string, name: string): string {
  const s = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(`${s}T00:00:00Z`))) {
    throw new EarthSearchError(`${name} must be a date in YYYY-MM-DD form`)
  }
  return s
}

function propString(props: Record<string, unknown> | undefined, key: string): string {
  const v = props?.[key]
  if (typeof v === "string") return v
  if (typeof v === "number" && Number.isFinite(v)) return String(v)
  return ""
}

function propList(props: Record<string, unknown> | undefined, key: string): string {
  const v = props?.[key]
  if (Array.isArray(v)) return v.map(String).join(", ")
  return propString(props, key)
}

function fmtCloud(props: Record<string, unknown> | undefined): string {
  const v = props?.["eo:cloud_cover"]
  return typeof v === "number" && Number.isFinite(v) ? `${v.toFixed(1)}%` : "n/a"
}

function fmtBbox(bbox?: number[]): string {
  if (!Array.isArray(bbox) || bbox.length < 4) return "n/a"
  return `[${bbox.slice(0, 4).map((n) => (typeof n === "number" ? n.toFixed(2) : "?")).join(", ")}]`
}

export async function listCollections(): Promise<string> {
  const data = await request<{ collections?: StacCollection[] }>(`${BASE}/collections`)
  const cols = Array.isArray(data.collections) ? data.collections : []
  if (!cols.length) throw new EarthSearchError("Earth Search returned no collections")
  const lines = [`Earth Search STAC collections — ${cols.length}`, ""]
  for (const c of cols) {
    if (!c.id) continue
    const start = c.extent?.temporal?.interval?.[0]?.[0] ?? "?"
    const year = start.slice(0, 4)
    const desc = normalize(c.description ?? "").slice(0, 110)
    lines.push(`${c.id} — ${c.title ?? "?"} — data from ${year}${desc ? ` — ${desc}${(c.description ?? "").length > 110 ? "…" : ""}` : ""}`)
  }
  lines.push("", "Use a collection id with search_scenes.")
  return cap(lines.join("\n"))
}

export async function searchScenes(opts: {
  collection: string
  west: number
  south: number
  east: number
  north: number
  start_date?: string
  end_date?: string
  max_cloud_cover?: number
  limit?: number
}): Promise<string> {
  const collection = validateCollection(opts.collection)
  const west = checkLon(opts.west, "west")
  const south = checkLat(opts.south, "south")
  const east = checkLon(opts.east, "east")
  const north = checkLat(opts.north, "north")
  if (west >= east) throw new EarthSearchError("west must be less than east")
  if (south >= north) throw new EarthSearchError("south must be less than north")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new EarthSearchError("limit must be an integer between 1 and 50")
  let datetime = ""
  if (opts.start_date !== undefined || opts.end_date !== undefined) {
    const start = opts.start_date !== undefined ? checkDate(opts.start_date, "start_date") : ""
    const end = opts.end_date !== undefined ? checkDate(opts.end_date, "end_date") : ""
    if (start && end && start > end) throw new EarthSearchError("start_date must not be after end_date")
    datetime = `${start ? `${start}T00:00:00Z` : ".."}/${end ? `${end}T23:59:59Z` : ".."}`
  }
  if (opts.max_cloud_cover !== undefined) {
    if (!Number.isFinite(opts.max_cloud_cover) || opts.max_cloud_cover < 0 || opts.max_cloud_cover > 100) {
      throw new EarthSearchError("max_cloud_cover must be between 0 and 100")
    }
  }
  const body: Record<string, unknown> = { collections: [collection], bbox: [west, south, east, north], limit }
  if (datetime) body.datetime = datetime
  if (opts.max_cloud_cover !== undefined) body.query = { "eo:cloud_cover": { lte: opts.max_cloud_cover } }
  const data = await request<SearchResponse>(`${BASE}/search`, { method: "POST", body: JSON.stringify(body) })
  const features = Array.isArray(data.features) ? data.features : []
  const matched = data.context?.matched ?? data.numberMatched ?? features.length
  if (!features.length) {
    return `No scenes matched ${collection} in bbox [${west}, ${south}, ${east}, ${north}]${datetime ? ` with datetime ${datetime}` : ""}. Try a larger area, a wider date range, or a higher cloud limit.`
  }
  const lines = [
    `Earth Search scenes — matched ${matched}, showing ${features.length} (${collection})`,
    "",
  ]
  for (const f of features) {
    const props = f.properties
    lines.push(
      `${f.id ?? "?"} — ${propString(props, "datetime") || "n/a"} — cloud ${fmtCloud(props)} — ${propString(props, "platform") || propString(props, "constellation") || "?"} — bbox ${fmtBbox(f.bbox)}`
    )
  }
  lines.push("", "Call get_scene with collection and item_id to see assets and links.")
  return cap(lines.join("\n"))
}

export async function getScene(opts: { collection: string; item_id: string }): Promise<string> {
  const collection = validateCollection(opts.collection)
  const id = (opts.item_id ?? "").trim()
  if (!id) throw new EarthSearchError("item_id must not be empty")
  if (id.length > 200 || !/^[A-Za-z0-9_.:-]+$/.test(id)) throw new EarthSearchError("item_id must be 1-200 letters, digits or . _ : -")
  const f = await request<StacFeature>(`${BASE}/collections/${collection}/items/${encodeURIComponent(id)}`)
  if (!f || !f.id) throw new EarthSearchError(`Earth Search returned no scene for ${collection}/${id}`)
  const props = f.properties
  const lines = [`# ${f.id}`]
  lines.push(`Collection: ${f.collection ?? collection}`)
  lines.push(`Datetime: ${propString(props, "datetime") || "n/a"}`)
  const platform = propString(props, "platform") || propString(props, "constellation")
  const instruments = propList(props, "instruments")
  if (platform || instruments) lines.push(`Platform: ${platform || "?"}${instruments ? ` · Instruments: ${instruments}` : ""}`)
  const details = [
    `Cloud cover: ${fmtCloud(props)}`,
    propString(props, "gsd") ? `GSD: ${propString(props, "gsd")} m` : "",
    propString(props, "proj:epsg") ? `EPSG: ${propString(props, "proj:epsg")}` : "",
  ].filter(Boolean)
  lines.push(details.join(" · "))
  if (f.bbox?.length) lines.push(`BBox: [${f.bbox.map((n) => (typeof n === "number" ? n.toFixed(4) : "?")).join(", ")}]`)
  const self = f.links?.find((l) => l.rel === "self")?.href
  if (self) lines.push(`Source: ${self}`)
  const assets = Object.entries(f.assets ?? {})
  if (assets.length) {
    lines.push("", `Assets (${assets.length}):`)
    for (const [key, asset] of assets.slice(0, 25)) {
      const roles = asset.roles?.length ? ` (${asset.roles.join(", ")})` : ""
      lines.push(`- ${key} — ${asset.title ?? key} — ${asset.type ?? "?"}${roles} — ${asset.href ?? "no href"}`)
    }
    if (assets.length > 25) lines.push(`… ${assets.length - 25} more assets not shown.`)
  }
  return cap(lines.join("\n"))
}
