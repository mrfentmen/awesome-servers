/**
 * Helioviewer API v2 — solar observatory data sources, status and image metadata.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Base: https://api.helioviewer.org/v2
 */
const BASE = "https://api.helioviewer.org/v2"
const UA = "awesome-servers-mcp/1.0 (helioviewer-mcp)"
const MAX_TEXT = 18000

export class HvError extends Error {}

interface DataSource {
  sourceId: number
  nickname: string
  path: string
  start: string
  end: string
}

const cache = new Map<string, string>()

export function resetCache(): void {
  cache.clear()
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

async function hvGet(path: string): Promise<string> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit !== undefined) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "*/*", "accept-encoding": "gzip", "user-agent": UA } })
    const body = await res.text()
    if (!res.ok) {
      const apiError = jsonError(body)
      if (apiError) throw new HvError(`Helioviewer: ${apiError}`)
      throw new HvError(`Helioviewer responded HTTP ${res.status}`)
    }
    cache.set(url, body)
    return body
  } catch (e) {
    if (e instanceof HvError) throw e
    if ((e as Error).name === "AbortError") throw new HvError("Helioviewer request timed out")
    throw new HvError(`Helioviewer request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function jsonError(body: string): string | null {
  try {
    const j = JSON.parse(body) as { error?: unknown }
    return typeof j.error === "string" && j.error ? j.error : null
  } catch {
    return null
  }
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body)
  } catch {
    throw new HvError("Helioviewer returned invalid JSON.")
  }
}

/** Data sources are nested by observatory / instrument / ... / measurement; leaves carry a numeric sourceId. */
export function flattenDataSources(node: unknown, path: string[] = []): DataSource[] {
  if (Array.isArray(node)) return node.flatMap((n) => flattenDataSources(n, path))
  if (!node || typeof node !== "object") return []
  const obj = node as Record<string, unknown>
  if (typeof obj.sourceId === "number" || (typeof obj.sourceId === "string" && /^\d+$/.test(obj.sourceId))) {
    return [
      {
        sourceId: Number(obj.sourceId),
        nickname: typeof obj.nickname === "string" ? obj.nickname : "",
        path: path.join("/"),
        start: typeof obj.start === "string" ? obj.start : "",
        end: typeof obj.end === "string" ? obj.end : "",
      },
    ]
  }
  return Object.entries(obj).flatMap(([k, v]) => flattenDataSources(v, [...path, k]))
}

export async function listDataSources(opts: { observatory?: string; keyword?: string; limit?: number } = {}): Promise<string> {
  const observatory = (opts.observatory ?? "").trim()
  const keyword = (opts.keyword ?? "").trim()
  if (observatory.length > 30) throw new HvError("observatory must be 30 characters or fewer")
  if (keyword.length > 60) throw new HvError("keyword must be 60 characters or fewer")
  const limit = opts.limit ?? 200
  if (!Number.isInteger(limit) || limit < 1 || limit > 400) throw new HvError("limit must be an integer between 1 and 400")

  const all = flattenDataSources(parseJson(await hvGet("/getDataSources/"))).sort((a, b) => a.sourceId - b.sourceId)
  if (!all.length) throw new HvError("Helioviewer returned no data sources.")
  const matched = all.filter((s) => {
    if (observatory) {
      const org = s.path.split("/")[0] ?? ""
      if (org.toLowerCase() !== observatory.toLowerCase()) return false
    }
    if (keyword) {
      const hay = `${s.path} ${s.nickname}`.toLowerCase()
      if (!hay.includes(keyword.toLowerCase())) return false
    }
    return true
  })
  const filters: string[] = []
  if (observatory) filters.push(`observatory=${observatory}`)
  if (keyword) filters.push(`keyword="${keyword}"`)
  const filterText = filters.length ? ` (${filters.join(", ")})` : ""
  if (!matched.length) return `No data sources match${filterText}.`
  const shown = matched.slice(0, limit)
  const lines = [
    `Helioviewer data sources — ${matched.length} of ${all.length} total${filterText}${matched.length > shown.length ? `, showing first ${shown.length}` : ""}`,
    "",
  ]
  for (const s of shown) {
    lines.push(`- sourceId ${s.sourceId} — ${s.path || "?"} — ${s.nickname || "(unnamed)"} — ${s.start || "?"} to ${s.end || "?"}`)
  }
  lines.push("", "Use a sourceId with get_closest_image. Source: Helioviewer, https://helioviewer.org")
  return cap(lines.join("\n"))
}

export async function getStatus(): Promise<string> {
  const data = parseJson(await hvGet("/getStatus/"))
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HvError("Helioviewer returned an unexpected status payload.")
  const entries = Object.entries(data as Record<string, unknown>)
    .filter(([, v]) => v && typeof v === "object")
    .sort(([a], [b]) => a.localeCompare(b))
  if (!entries.length) return "Helioviewer status: no observatories reported."
  const lines = ["Helioviewer instrument status (secondsBehind = age of the latest image):", ""]
  for (const [key, raw] of entries) {
    const v = raw as { time?: unknown; level?: unknown; secondsBehind?: unknown; measurement?: unknown }
    const measurement = typeof v.measurement === "string" ? v.measurement : "(unknown)"
    const time = typeof v.time === "string" ? v.time : "?"
    const behind = typeof v.secondsBehind === "number" ? v.secondsBehind : "?"
    const level = typeof v.level === "number" ? v.level : "?"
    lines.push(`- ${key} — ${measurement} — last image ${time} (${behind} s behind, level ${level})`)
  }
  lines.push("", "Source: Helioviewer, https://helioviewer.org")
  return cap(lines.join("\n"))
}

export function normalizeDate(raw: string): string {
  const s = (raw ?? "").trim()
  if (!s) throw new HvError("date must not be empty")
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?Z?$/.exec(s)
  if (!m) throw new HvError("date must look like 2026-12-01T00:00:00Z, 2026-12-01 12:30 or 2026-12-01")
  const hh = m[4] ?? "00"
  const mm = m[5] ?? "00"
  const ss = m[6] ?? "00"
  const iso = `${m[1]}-${m[2]}-${m[3]}T${hh}:${mm}:${ss}Z`
  const d = new Date(iso)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 19) !== `${m[1]}-${m[2]}-${m[3]}T${hh}:${mm}:${ss}`) {
    throw new HvError(`date is not a valid calendar date/time: ${s}`)
  }
  return iso
}

export async function getClosestImage(opts: { date: string; source_id: number }): Promise<string> {
  const iso = normalizeDate(opts.date)
  const id = opts.source_id
  if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > 999999) {
    throw new HvError("source_id must be an integer between 1 and 999999 (see list_data_sources)")
  }
  const data = parseJson(await hvGet(`/getClosestImage/?date=${encodeURIComponent(iso)}&sourceId=${id}`)) as Record<string, unknown>
  if (!data || typeof data !== "object" || data.id === undefined) {
    throw new HvError("Helioviewer returned no image for that date and source_id.")
  }
  const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null)
  const lines = [`# ${typeof data.name === "string" ? data.name : "Image"} — image id ${String(data.id)}`]
  lines.push(`Date: ${typeof data.date === "string" ? data.date : "?"} (requested ${iso})`)
  lines.push(`Source ID: ${id}`)
  if (num(data.width) !== null && num(data.height) !== null) lines.push(`Dimensions: ${data.width} x ${data.height} px`)
  if (num(data.scale) !== null) lines.push(`Scale: ${(num(data.scale) as number).toFixed(4)} arcsec/px`)
  if (num(data.rsun) !== null) lines.push(`Sun radius: ${(num(data.rsun) as number).toFixed(2)} px`)
  if (num(data.dsun) !== null) lines.push(`Sun distance: ${num(data.dsun)} m`)
  if (num(data.rotation) !== null) lines.push(`Rotation: ${num(data.rotation)} deg`)
  lines.push("", "Use get_image_header with this image id for the FITS header. Source: Helioviewer, https://helioviewer.org")
  return cap(lines.join("\n"))
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim()
}

/** Pull every <TAG>value</TAG> pair inside a section of the JP2 header XML. */
export function parseHeaderSection(xml: string, section: string): Array<[string, string]> {
  const sec = new RegExp(`<${section}>([\\s\\S]*?)</${section}>`, "i").exec(xml)
  if (!sec) return []
  const out: Array<[string, string]> = []
  const re = /<([A-Za-z0-9_.-]+)>([^<]*)<\/\1>/g
  let m: RegExpExecArray | null
  while ((m = re.exec(sec[1])) !== null) {
    out.push([m[1], decodeXml(m[2])])
  }
  return out
}

export async function getImageHeader(opts: { id: number }): Promise<string> {
  const id = opts.id
  if (typeof id !== "number" || !Number.isInteger(id) || id < 1) throw new HvError("id must be a positive integer image id (from get_closest_image)")
  const body = await hvGet(`/getJP2Header/?id=${id}`)
  const trimmed = body.trimStart()
  if (trimmed.startsWith("{")) {
    const apiError = jsonError(body)
    throw new HvError(apiError ? `Helioviewer: ${apiError}` : "Helioviewer returned an unexpected JSON response for the header.")
  }
  const fits = parseHeaderSection(body, "fits")
  if (!fits.length) throw new HvError(`Helioviewer returned no FITS header for image id ${id}.`)
  const lines = [`# JP2 / FITS header — image id ${id}`, "", "FITS:"]
  for (const [k, v] of fits) lines.push(`${k}: ${v}`)
  const hv = parseHeaderSection(body, "helioviewer")
  if (hv.length) {
    lines.push("", "Helioviewer:")
    for (const [k, v] of hv) lines.push(`${k}: ${v}`)
  }
  return cap(lines.join("\n"))
}
