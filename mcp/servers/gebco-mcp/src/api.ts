/**
 * GEBCO — General Bathymetric Chart of the Oceans (bathymetry and seafloor data).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - WMS GetCapabilities: https://wms.gebco.net/mapserv?service=WMS&version=1.3.0&request=GetCapabilities
 *  - Download portal metadata: https://download.gebco.net/api/grids and https://download.gebco.net/api/formats
 *
 * Limitation found while probing: the GEBCO WMS advertises queryable layers but
 * GetFeatureInfo returns "Search returned no results." for every tested point and
 * format, so this server exposes layer/grid metadata and builds GetMap image URLs
 * instead of numeric elevation lookups.
 */
const UA = "awesome-servers-mcp/1.0 (gebco-mcp)"
const WMS_URL = "https://wms.gebco.net/mapserv"
const CAPS_URL = `${WMS_URL}?service=WMS&version=1.3.0&request=GetCapabilities`
const GRIDS_URL = "https://download.gebco.net/api/grids"
const FORMATS_URL = "https://download.gebco.net/api/formats"
const MAX_TEXT = 18000

export class GebcoError extends Error {}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "*/*" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new GebcoError(`GEBCO request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new GebcoError(`GEBCO responded HTTP ${res.status}`)
  return res.text()
}

async function fetchJson(url: string): Promise<unknown> {
  const body = await fetchText(url)
  try {
    return JSON.parse(body)
  } catch {
    throw new GebcoError("GEBCO returned invalid JSON")
  }
}

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim()
}

function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1].replace(/<[^>]+>/g, "")) : ""
}

function attr(block: string, name: string): string {
  const m = block.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`))
  return m ? decode(m[1]) : ""
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v)
  return null
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function squash(s: string): string {
  return s.replace(/\s+/g, " ").trim()
}

export interface WmsLayer {
  name: string
  title: string
  abstract: string
  queryable: boolean
}

export function parseCapabilities(xml: string): WmsLayer[] {
  if (!/<(?:WMS_Capabilities|WMT_MS_Capabilities)\b/.test(xml)) {
    throw new GebcoError("GEBCO WMS GetCapabilities did not return XML")
  }
  const layers: WmsLayer[] = []
  for (const m of xml.matchAll(/<Layer\b([^>]*)>\s*<Name>([^<]+)<\/Name>([\s\S]*?)<\/Layer>/g)) {
    const name = decode(m[2])
    if (!name) continue
    layers.push({
      name,
      title: tag(m[3], "Title"),
      abstract: squash(tag(m[3], "Abstract")),
      queryable: attr(m[1], "queryable") === "1",
    })
  }
  if (layers.length === 0) throw new GebcoError("GEBCO WMS GetCapabilities lists no layers")
  return layers
}

export interface GebcoGrid {
  id: number | null
  name: string
  groupName: string
  displayName: string
  description: string
  wmsLayer: string
  xMin: number | null
  xMax: number | null
  yMin: number | null
  yMax: number | null
  sources: { name: string; displayName: string; wmsLayer: string }[]
}

export function parseGrids(payload: unknown): GebcoGrid[] {
  if (!Array.isArray(payload)) throw new GebcoError("GEBCO grids endpoint returned an unexpected response")
  const out: GebcoGrid[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    const name = str(o.name)
    if (!name) continue
    const sources: { name: string; displayName: string; wmsLayer: string }[] = []
    if (Array.isArray(o.data_sources)) {
      for (const s of o.data_sources) {
        if (typeof s !== "object" || s === null) continue
        const so = s as Record<string, unknown>
        sources.push({ name: str(so.name), displayName: str(so.display_name), wmsLayer: str(so.wms_layer) })
      }
    }
    out.push({
      id: num(o.id),
      name,
      groupName: str(o.group_name),
      displayName: str(o.display_name),
      description: squash(str(o.description)),
      wmsLayer: str(o.wms_layer),
      xMin: num(o.x_min),
      xMax: num(o.x_max),
      yMin: num(o.y_min),
      yMax: num(o.y_max),
      sources,
    })
  }
  if (out.length === 0) throw new GebcoError("GEBCO grids endpoint returned no grids")
  return out
}

export interface GebcoFormat {
  id: number | null
  name: string
  displayName: string
  category: string
}

export function parseFormats(payload: unknown): GebcoFormat[] {
  if (!Array.isArray(payload)) throw new GebcoError("GEBCO formats endpoint returned an unexpected response")
  const out: GebcoFormat[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    const name = str(o.name)
    if (!name) continue
    out.push({ id: num(o.id), name, displayName: str(o.display_name), category: str(o.category) })
  }
  if (out.length === 0) throw new GebcoError("GEBCO formats endpoint returned no formats")
  return out
}

export async function listLayers(): Promise<string> {
  const layers = parseCapabilities(await fetchText(CAPS_URL))
  const lines = layers.map((l) => `- ${l.name}: ${l.title || "untitled"}${l.queryable ? " (queryable)" : ""}`)
  return limitText(
    `GEBCO — WMS layers at wms.gebco.net (${layers.length})\n${lines.join("\n")}\nNote: GEBCO WMS does not return numeric point values (GetFeatureInfo is empty); use map_url for map images and list_grids for the data download portal.`
  )
}

export async function listGrids(): Promise<string> {
  const grids = parseGrids(await fetchJson(GRIDS_URL))
  const lines = grids.map((g) => {
    const bounds =
      g.xMin !== null && g.xMax !== null && g.yMin !== null && g.yMax !== null
        ? `; bounds ${g.xMin}..${g.xMax}, ${g.yMin}..${g.yMax}`
        : ""
    const desc = g.description ? ` — ${g.description.slice(0, 140)}${g.description.length > 140 ? "…" : ""}` : ""
    return `- ${g.id ?? "?"}: ${g.groupName} ${g.displayName} (${g.name}) — WMS layer ${g.wmsLayer || "n/a"}${bounds}${desc}`
  })
  return limitText(`GEBCO — downloadable grids on download.gebco.net (${grids.length})\n${lines.join("\n")}`)
}

export async function listFormats(): Promise<string> {
  const formats = parseFormats(await fetchJson(FORMATS_URL))
  const lines = formats.map((f) => `- ${f.id ?? "?"}: ${f.displayName || f.name} (${f.name}) — ${f.category || "n/a"}`)
  return limitText(`GEBCO — download formats on download.gebco.net (${formats.length})\n${lines.join("\n")}`)
}

export async function mapUrl(
  layer: string,
  latMin: number,
  lonMin: number,
  latMax: number,
  lonMax: number,
  width = 1024,
  height = 1024
): Promise<string> {
  if (!Number.isFinite(latMin) || !Number.isFinite(latMax) || latMin < -90 || latMax > 90 || latMin >= latMax) {
    throw new GebcoError("lat_min and lat_max must satisfy -90 <= lat_min < lat_max <= 90")
  }
  if (!Number.isFinite(lonMin) || !Number.isFinite(lonMax) || lonMin < -180 || lonMax > 180 || lonMin >= lonMax) {
    throw new GebcoError("lon_min and lon_max must satisfy -180 <= lon_min < lon_max <= 180")
  }
  for (const [label, v] of [["width", width], ["height", height]] as const) {
    if (!Number.isInteger(v) || v < 64 || v > 4096) throw new GebcoError(`${label} must be an integer from 64 to 4096`)
  }
  const layers = parseCapabilities(await fetchText(CAPS_URL))
  if (!layers.some((l) => l.name === layer)) {
    throw new GebcoError(`Unknown GEBCO WMS layer "${layer}". Available layers: ${layers.map((l) => l.name).join(", ")}`)
  }
  const params = new URLSearchParams({
    service: "WMS",
    version: "1.3.0",
    request: "GetMap",
    layers: layer,
    styles: "",
    crs: "EPSG:4326",
    bbox: `${latMin},${lonMin},${latMax},${lonMax}`,
    width: String(width),
    height: String(height),
    format: "image/png",
  })
  return `GEBCO — WMS map URL (${layer}, lat ${latMin}..${latMax}, lon ${lonMin}..${lonMax}, ${width}x${height})\n${WMS_URL}?${params.toString()}`
}
