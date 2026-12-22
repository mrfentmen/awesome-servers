/**
 * NOAA National Water Prediction Service (NWPS) API v1.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Docs: https://api.water.noaa.gov/nwps/v1/docs/
 * Rate limit: 10 requests per 5 minutes per client.
 */
const BASE = "https://api.water.noaa.gov/nwps/v1"
const UA = "awesome-servers-mcp/1.0 (nwps-mcp)"
const MAX_TEXT = 18000

export class NwpsError extends Error {}

interface FloodCategory {
  stage?: number
  flow?: number
}

interface GaugeStatusPoint {
  primary?: number
  primaryUnit?: string
  secondary?: number
  secondaryUnit?: string
  floodCategory?: string
  validTime?: string
}

interface GaugeFlood {
  stageUnits?: string
  flowUnits?: string
  categories?: Record<string, FloodCategory>
  crests?: { historic?: Array<{ occurredTime?: string; stage?: number }> }
}

interface Gauge {
  lid?: string
  usgsId?: string
  reachId?: string
  name?: string
  description?: string
  rfc?: { abbreviation?: string; name?: string }
  wfo?: { abbreviation?: string; name?: string }
  state?: { abbreviation?: string; name?: string }
  county?: string
  timeZone?: string
  latitude?: number
  longitude?: number
  status?: { observed?: GaugeStatusPoint; forecast?: GaugeStatusPoint }
  flood?: GaugeFlood
  upstreamLid?: string
  downstreamLid?: string
}

interface StagePoint {
  validTime?: string
  generatedTime?: string
  primary?: number
  secondary?: number
}

interface StageSeries {
  pedts?: string
  issuedTime?: string
  wfo?: string
  timeZone?: string
  primaryName?: string
  primaryUnits?: string
  secondaryName?: string
  secondaryUnits?: string
  data?: StagePoint[]
}

interface StageFlow {
  observed?: StageSeries
  forecast?: StageSeries
}

interface RiverLink {
  LID?: string
  Name?: string
}

interface RiverFlow {
  startingPoint?: RiverLink
  upstream?: RiverLink[]
  downstream?: RiverLink[]
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson<T>(path: string): Promise<T> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit !== undefined) return hit as T
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) {
      let detail = ""
      try {
        const body = (await res.json()) as { message?: string; error?: { message?: string } }
        detail = body.error?.message ?? body.message ?? ""
      } catch {
        // Keep the status-only message if the error body is not JSON.
      }
      throw new NwpsError(`NWPS responded HTTP ${res.status}${detail ? `: ${detail}` : ""}`)
    }
    const data = (await res.json()) as T
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof NwpsError) throw e
    if ((e as Error).name === "AbortError") throw new NwpsError("NWPS request timed out")
    throw new NwpsError(`NWPS request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function normalizeGaugeId(raw: string): string {
  const id = (raw ?? "").trim()
  if (!id) throw new NwpsError("gauge_id must not be empty")
  if (!/^[A-Za-z0-9]{3,20}$/.test(id)) {
    throw new NwpsError("gauge_id must be 3-20 letters or digits (a LID like ARNM7 or a USGS ID like 13334300)")
  }
  return id.toUpperCase()
}

function checkLon(value: number, name: string): number {
  if (!Number.isFinite(value) || value < -180 || value > 180) throw new NwpsError(`${name} must be between -180 and 180`)
  return value
}

function checkLat(value: number, name: string): number {
  if (!Number.isFinite(value) || value < -90 || value > 90) throw new NwpsError(`${name} must be between -90 and 90`)
  return value
}

function validNumber(value?: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > -900
}

function fmtValue(value?: number, unit?: string): string {
  return validNumber(value) ? `${value}${unit ? ` ${unit}` : ""}` : "n/a"
}

function fmtStatus(label: string, point?: GaugeStatusPoint): string {
  if (!point) return `${label}: n/a`
  const stage = fmtValue(point.primary, point.primaryUnit)
  const flow = fmtValue(point.secondary, point.secondaryUnit)
  const parts = [stage, flow === "n/a" ? "" : `/ ${flow}`].filter(Boolean)
  const category = point.floodCategory ? ` — ${point.floodCategory}` : ""
  const when = point.validTime && !point.validTime.startsWith("0001-") ? ` (${point.validTime})` : ""
  return `${label}: ${parts.join(" ")}${category}${when}`
}

function coord(value?: number): string {
  return typeof value === "number" && Number.isFinite(value) ? value.toFixed(4) : "?"
}

export async function listGauges(opts: {
  min_longitude: number
  min_latitude: number
  max_longitude: number
  max_latitude: number
  query?: string
  limit?: number
}): Promise<string> {
  const minLon = checkLon(opts.min_longitude, "min_longitude")
  const minLat = checkLat(opts.min_latitude, "min_latitude")
  const maxLon = checkLon(opts.max_longitude, "max_longitude")
  const maxLat = checkLat(opts.max_latitude, "max_latitude")
  if (minLon >= maxLon) throw new NwpsError("min_longitude must be less than max_longitude")
  if (minLat >= maxLat) throw new NwpsError("min_latitude must be less than max_latitude")
  const queryRaw = (opts.query ?? "").trim()
  if (queryRaw.length > 100) throw new NwpsError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 40
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new NwpsError("limit must be an integer between 1 and 200")
  const params = new URLSearchParams({
    "bbox.xmin": String(minLon),
    "bbox.ymin": String(minLat),
    "bbox.xmax": String(maxLon),
    "bbox.ymax": String(maxLat),
    srid: "EPSG_4326",
  })
  const data = await getJson<{ gauges?: Gauge[] }>(`/gauges?${params.toString()}`)
  const all = Array.isArray(data.gauges) ? data.gauges : []
  if (!all.length) return `No NWPS gauges found in bbox [${minLon}, ${minLat}, ${maxLon}, ${maxLat}]. Try a larger area.`
  const query = queryRaw.toLowerCase()
  const matched = all.filter((g) => {
    if (!g.lid) return false
    if (!query) return true
    const hay = `${g.lid} ${g.usgsId ?? ""} ${g.name ?? ""} ${g.state?.abbreviation ?? ""} ${g.state?.name ?? ""}`.toLowerCase()
    return hay.includes(query)
  })
  if (!matched.length) {
    return `No gauges in that area match "${queryRaw}". ${all.length} gauges are in the bounding box; call list_gauges without query to see them.`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `NWPS gauges — ${matched.length} match${matched.length === 1 ? "" : "es"} of ${all.length} in bbox [${minLon}, ${minLat}, ${maxLon}, ${maxLat}]${matched.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const g of shown) {
    const obs = g.status?.observed
    const state = g.state?.abbreviation ?? g.state?.name ?? "?"
    const obsText = obs ? `${fmtValue(obs.primary, obs.primaryUnit)}${obs.floodCategory ? ` (${obs.floodCategory})` : ""}` : "n/a"
    lines.push(
      `${g.lid} — ${g.name ?? "?"} — ${state}${g.usgsId ? ` — USGS ${g.usgsId}` : ""} — ${coord(g.latitude)}, ${coord(g.longitude)} — observed: ${obsText}`
    )
  }
  lines.push("", "Call get_gauge, get_stage_flow or get_river_links with a gauge_id.")
  return cap(lines.join("\n"))
}

export async function getGauge(opts: { gauge_id: string }): Promise<string> {
  const id = normalizeGaugeId(opts.gauge_id)
  const g = await getJson<Gauge>(`/gauges/${encodeURIComponent(id)}`)
  if (!g || !g.lid) throw new NwpsError(`NWPS returned no gauge data for ${id}`)
  const lines = [`# ${g.name ?? g.lid} (${g.lid})`]
  const ids = [`USGS ID: ${g.usgsId || "n/a"}`, `Reach ID: ${g.reachId || "n/a"}`]
  lines.push(ids.join(" · "))
  if (g.description) lines.push(`Description: ${g.description}`)
  const place = [g.state?.name, g.county ? `${g.county} County` : ""].filter(Boolean).join(", ")
  if (place) lines.push(`Place: ${place}`)
  if (g.rfc?.name || g.wfo?.name) {
    lines.push(`Forecast office: ${[g.rfc?.name, g.wfo?.name].filter(Boolean).join(" · ")}`)
  }
  lines.push(`Location: ${coord(g.latitude)}, ${coord(g.longitude)}${g.timeZone ? ` · ${g.timeZone}` : ""}`)
  lines.push(fmtStatus("Observed", g.status?.observed))
  lines.push(fmtStatus("Forecast", g.status?.forecast))
  const cats = g.flood?.categories
  if (cats) {
    const parts = ["action", "minor", "moderate", "major"]
      .map((name) => (validNumber(cats[name]?.stage) ? `${name} ${cats[name]?.stage}` : ""))
      .filter(Boolean)
    if (parts.length) lines.push(`Flood stages (${g.flood?.stageUnits ?? "ft"}): ${parts.join(", ")}`)
  }
  const crests = g.flood?.crests?.historic ?? []
  if (crests.length) {
    const top = crests
      .filter((c) => validNumber(c.stage))
      .slice(0, 3)
      .map((c) => `${c.stage} (${(c.occurredTime ?? "").slice(0, 10) || "?"})`)
    if (top.length) lines.push(`Top historic crests (${g.flood?.stageUnits ?? "ft"}): ${top.join(", ")}`)
  }
  if (g.upstreamLid || g.downstreamLid) {
    lines.push(`River links: upstream ${g.upstreamLid || "n/a"} · downstream ${g.downstreamLid || "n/a"}`)
  }
  lines.push("", `Source: https://water.noaa.gov/gauges/${g.lid.toLowerCase()}`)
  return cap(lines.join("\n"))
}

function formatSeries(label: string, series: StageSeries | undefined, points: number): string[] {
  if (!series) return [`${label}: not available`]
  const issued = series.issuedTime && !series.issuedTime.startsWith("0001-") ? series.issuedTime : ""
  const data = Array.isArray(series.data) ? series.data : []
  if (!data.length && !series.pedts && !issued) return [`${label}: not available`]
  const lines: string[] = []
  const header = `${label} (${series.pedts ?? "?"})${issued ? ` — issued ${issued}` : ""}`
  lines.push(header)
  lines.push(
    `Units: ${series.primaryName ?? "Primary"} (${series.primaryUnits || "?"}), ${series.secondaryName ?? "Secondary"} (${series.secondaryUnits || "?"})`
  )
  if (!data.length) {
    lines.push(`${label.toLowerCase()} data is not available for this gauge.`)
    return lines
  }
  const shown = data.slice(-points)
  if (data.length > shown.length) lines.push(`Showing the last ${shown.length} of ${data.length} points.`)
  for (const p of shown) {
    const primary = fmtValue(p.primary, series.primaryUnits)
    const secondary = validNumber(p.secondary) ? ` / ${fmtValue(p.secondary, series.secondaryUnits)}` : ""
    lines.push(`- ${p.validTime ?? "?"} — ${primary}${secondary}`)
  }
  return lines
}

export async function getStageFlow(opts: { gauge_id: string; points?: number }): Promise<string> {
  const id = normalizeGaugeId(opts.gauge_id)
  const points = opts.points ?? 8
  if (!Number.isInteger(points) || points < 1 || points > 50) throw new NwpsError("points must be an integer between 1 and 50")
  const sf = await getJson<StageFlow>(`/gauges/${encodeURIComponent(id)}/stageflow`)
  const lines = [`# ${id} stage and flow`, ""]
  lines.push(...formatSeries("Observed", sf.observed, points), "")
  lines.push(...formatSeries("Forecast", sf.forecast, points))
  return cap(lines.join("\n"))
}

export async function getRiverLinks(opts: { gauge_id: string }): Promise<string> {
  const id = normalizeGaugeId(opts.gauge_id)
  const rf = await getJson<RiverFlow>(`/gauges/${encodeURIComponent(id)}/riverflow`)
  const start = rf.startingPoint
  if (!start?.LID) throw new NwpsError(`NWPS returned no river links for ${id}`)
  const fmt = (list?: RiverLink[]): string[] =>
    (list ?? []).filter((x) => x.LID).map((x) => `- ${x.LID} — ${x.Name ?? "?"}`)
  const up = fmt(rf.upstream)
  const down = fmt(rf.downstream)
  const lines = [
    `# River links for ${start.LID} — ${start.Name ?? "?"}`,
    "",
    `Upstream (${up.length}):`,
    ...(up.length ? up : ["- none listed"]),
    "",
    `Downstream (${down.length}):`,
    ...(down.length ? down : ["- none listed"]),
  ]
  return cap(lines.join("\n"))
}
