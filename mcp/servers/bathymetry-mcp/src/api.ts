/**
 * Ocean depth — EMODnet Bathymetry WMS (mean depth layer), keyless.
 *
 * Source: https://ows.emodnet-bathymetry.eu/wms
 *   GetFeatureInfo on layer `emodnet:mean` with EPSG:4326 (bbox order lat,lon),
 *   returning JSON features with properties.Depth in metres:
 *   negative = below sea level, positive = land elevation above sea level.
 *
 * Coverage: European seas and nearby waters. Other areas return no data.
 */
const WMS = "https://ows.emodnet-bathymetry.eu/wms"
const UA = "awesome-servers-mcp/1.0 (bathymetry-mcp)"
const MAX_TEXT = 18000

export class BathymetryError extends Error {}

interface Point {
  lat: number
  lon: number
}

const cache = new Map<string, number | null>()

export function resetCache(): void {
  cache.clear()
}

function validatePoint(lat: number, lon: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new BathymetryError("lat must be between -90 and 90")
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new BathymetryError("lon must be between -180 and 180")
}

async function fetchDepth(lat: number, lon: number): Promise<number | null> {
  validatePoint(lat, lon)
  const key = `${lat},${lon}`
  if (cache.has(key)) return cache.get(key) as number | null
  const url = new URL(WMS)
  url.searchParams.set("service", "WMS")
  url.searchParams.set("version", "1.3.0")
  url.searchParams.set("request", "GetFeatureInfo")
  url.searchParams.set("layers", "emodnet:mean")
  url.searchParams.set("query_layers", "emodnet:mean")
  url.searchParams.set("info_format", "application/json")
  url.searchParams.set("crs", "EPSG:4326")
  url.searchParams.set("bbox", `${lat - 0.2},${lon - 0.2},${lat + 0.2},${lon + 0.2}`)
  url.searchParams.set("width", "101")
  url.searchParams.set("height", "101")
  url.searchParams.set("i", "50")
  url.searchParams.set("j", "50")
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) throw new BathymetryError(`EMODnet responded HTTP ${res.status}`)
    const raw = await res.text()
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      throw new BathymetryError("EMODnet returned a non-JSON reply (point outside the bathymetry grid?)")
    }
    const features = (data as { features?: unknown })?.features
    if (!Array.isArray(features)) throw new BathymetryError("EMODnet returned an unexpected reply")
    let depth: number | null = null
    for (const f of features) {
      const props = (f as { properties?: { Depth?: unknown } })?.properties
      if (!props || props.Depth === null || props.Depth === undefined) continue
      const value = Number(props.Depth)
      if (Number.isFinite(value)) {
        depth = value
        break
      }
    }
    cache.set(key, depth)
    return depth
  } catch (e) {
    if (e instanceof BathymetryError) throw e
    if ((e as Error).name === "AbortError") throw new BathymetryError("EMODnet request timed out")
    throw new BathymetryError(`EMODnet request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function describe(lat: number, lon: number, depth: number | null): string {
  const at = `${lat.toFixed(3)}, ${lon.toFixed(3)}`
  if (depth === null) return `${at} — no data (EMODnet mean bathymetry covers European seas and nearby waters)`
  if (depth < 0) return `${at} — depth ${Math.abs(depth).toFixed(1)} m below sea level`
  return `${at} — elevation ${depth.toFixed(1)} m above sea level`
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use fewer points or samples]`
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)))
}

export async function depthAt(opts: { lat: number; lon: number }): Promise<string> {
  validatePoint(opts.lat, opts.lon)
  const depth = await fetchDepth(opts.lat, opts.lon)
  return [
    `EMODnet mean bathymetry — ${opts.lat}, ${opts.lon}`,
    "",
    describe(opts.lat, opts.lon, depth),
    "",
    `Source: EMODnet Bathymetry WMS (layer emodnet:mean). Negative depths are below sea level; positive values are land elevation.`,
  ].join("\n")
}

export async function depthAtMany(opts: { points: Point[] }): Promise<string> {
  const points = opts.points
  if (!Array.isArray(points) || points.length < 1 || points.length > 12) {
    throw new BathymetryError("points must contain 1 to 12 {lat, lon} objects")
  }
  for (const p of points) {
    if (!p || typeof p.lat !== "number" || typeof p.lon !== "number") {
      throw new BathymetryError("each point needs numeric lat and lon")
    }
    validatePoint(p.lat, p.lon)
  }
  const lines = [`EMODnet mean bathymetry — ${points.length} point${points.length === 1 ? "" : "s"}`, ""]
  for (const p of points) {
    const depth = await fetchDepth(p.lat, p.lon)
    lines.push(describe(p.lat, p.lon, depth))
  }
  lines.push("", "Source: EMODnet Bathymetry WMS (layer emodnet:mean).")
  return cap(lines.join("\n"))
}

export async function depthTransect(opts: {
  start_lat: number
  start_lon: number
  end_lat: number
  end_lon: number
  samples?: number
}): Promise<string> {
  validatePoint(opts.start_lat, opts.start_lon)
  validatePoint(opts.end_lat, opts.end_lon)
  const samples = opts.samples ?? 10
  if (!Number.isInteger(samples) || samples < 2 || samples > 20) {
    throw new BathymetryError("samples must be an integer between 2 and 20")
  }
  const km = distanceKm(opts.start_lat, opts.start_lon, opts.end_lat, opts.end_lon)
  const lines = [
    `EMODnet mean bathymetry transect — ${samples} samples over ${km.toFixed(1)} km (great-circle)`,
    "",
  ]
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1)
    const lat = opts.start_lat + (opts.end_lat - opts.start_lat) * t
    const lon = opts.start_lon + (opts.end_lon - opts.start_lon) * t
    const depth = await fetchDepth(lat, lon)
    lines.push(`${i + 1}. ${describe(lat, lon, depth)}`)
  }
  lines.push("", "Source: EMODnet Bathymetry WMS (layer emodnet:mean).")
  return cap(lines.join("\n"))
}
