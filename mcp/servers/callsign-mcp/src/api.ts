/**
 * Amateur radio callsign lookup — callook.info (US FCC amateur licence data), keyless.
 *
 * Source: https://callook.info/:CALLSIGN/json
 *   Valid callsigns return a record with status "VALID", licensee name, address,
 *   location (latitude/longitude strings + Maidenhead grid), current/previous
 *   operator class, trustee (for clubs) and otherInfo (grant/expiry dates, FRN, ULS link).
 *   Unknown callsigns return HTTP 200 with { "status": "INVALID" }.
 *
 * callook.info covers US-issued callsigns only.
 */
const BASE = "https://callook.info"
const UA = "awesome-servers-mcp/1.0 (callsign-mcp)"
const MAX_TEXT = 18000

export class CallsignError extends Error {}

interface Callook {
  status?: string
  type?: string
  current?: { callsign?: string; operClass?: string }
  previous?: { callsign?: string; operClass?: string }
  trustee?: { callsign?: string; name?: string }
  name?: string
  address?: { line1?: string; line2?: string; attn?: string }
  location?: { latitude?: string; longitude?: string; gridsquare?: string }
  otherInfo?: { grantDate?: string; expiryDate?: string; lastActionDate?: string; frn?: string; ulsUrl?: string }
}

const cache = new Map<string, Callook>()

export function resetCache(): void {
  cache.clear()
}

function normalizeCallsign(input: string): string {
  const call = (input ?? "").trim().toUpperCase()
  if (!/^[A-Z0-9]{3,10}$/.test(call)) throw new CallsignError("callsign must be 3 to 10 letters or digits")
  return call
}

async function fetchCallsign(call: string): Promise<Callook> {
  const hit = cache.get(call)
  if (hit) return hit
  const url = `${BASE}/${call}/json`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) throw new CallsignError(`Callook responded HTTP ${res.status}`)
    const raw = await res.text()
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      throw new CallsignError("Callook returned invalid JSON")
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new CallsignError("Callook returned an unexpected reply")
    const record = data as Callook
    if (typeof record.status !== "string" || !record.status.trim()) throw new CallsignError("Callook returned an unexpected reply")
    cache.set(call, record)
    return record
  } catch (e) {
    if (e instanceof CallsignError) throw e
    if ((e as Error).name === "AbortError") throw new CallsignError("Callook request timed out")
    throw new CallsignError(`Callook request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function parseCoord(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function locationOf(raw: Callook): { lat: number; lon: number; grid?: string } | null {
  const lat = parseCoord(raw.location?.latitude)
  const lon = parseCoord(raw.location?.longitude)
  if (lat === null || lon === null) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  return { lat, lon, grid: raw.location?.gridsquare?.trim() || undefined }
}

function formatCallsign(call: string, raw: Callook): string {
  if (raw.status !== "VALID") {
    return [`# ${call} — ${(raw.status ?? "UNKNOWN").trim()}`, "", "No matching US amateur radio licence found (callook.info)."].join("\n")
  }
  const lines: string[] = [`# ${raw.current?.callsign?.trim() || call} — VALID${raw.type?.trim() ? ` (${raw.type.trim()})` : ""}`]
  const details: string[] = []
  if (raw.name?.trim()) details.push(`Name: ${raw.name.trim()}`)
  if (raw.trustee?.name?.trim()) {
    details.push(`Trustee: ${raw.trustee.name.trim()}${raw.trustee.callsign?.trim() ? ` (${raw.trustee.callsign.trim()})` : ""}`)
  }
  if (raw.current?.operClass?.trim()) details.push(`Operator class: ${raw.current.operClass.trim()}`)
  const addr = [raw.address?.attn, raw.address?.line1, raw.address?.line2]
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter(Boolean)
  if (addr.length) details.push(`Address: ${addr.join(", ")}`)
  const loc = locationOf(raw)
  if (loc || raw.location?.gridsquare?.trim()) {
    const parts: string[] = []
    if (raw.location?.gridsquare?.trim()) parts.push(`grid ${raw.location.gridsquare.trim()}`)
    if (loc) parts.push(`${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`)
    details.push(`Location: ${parts.join(" — ")}`)
  }
  const oi = raw.otherInfo
  if (oi?.grantDate?.trim()) details.push(`Granted: ${oi.grantDate.trim()}`)
  if (oi?.expiryDate?.trim()) details.push(`Expires: ${oi.expiryDate.trim()}`)
  if (oi?.lastActionDate?.trim()) details.push(`Last action: ${oi.lastActionDate.trim()}`)
  if (oi?.frn?.trim()) details.push(`FRN: ${oi.frn.trim()}`)
  if (raw.previous?.callsign?.trim()) {
    details.push(`Previous callsign: ${raw.previous.callsign.trim()}${raw.previous.operClass?.trim() ? ` (${raw.previous.operClass.trim()})` : ""}`)
  }
  if (oi?.ulsUrl?.trim()) details.push(`FCC ULS: ${oi.ulsUrl.trim()}`)
  lines.push("", ...details, "", `Source: ${BASE}/${call}/json`)
  return lines.join("\n")
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use fewer callsigns]`
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)))
}

function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180
  const l1 = toRad(lat1)
  const l2 = toRad(lat2)
  const dLon = toRad(lon2 - lon1)
  const y = Math.sin(dLon) * Math.cos(l2)
  const x = Math.cos(l1) * Math.sin(l2) - Math.sin(l1) * Math.cos(l2) * Math.cos(dLon)
  return (Math.atan2(y, x) * (180 / Math.PI) + 360) % 360
}

const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]

export async function lookupCallsign(opts: { callsign: string }): Promise<string> {
  const call = normalizeCallsign(opts.callsign)
  return formatCallsign(call, await fetchCallsign(call))
}

export async function lookupCallsigns(opts: { callsigns: string[] }): Promise<string> {
  const list = opts.callsigns
  if (!Array.isArray(list) || list.length < 2 || list.length > 10) throw new CallsignError("callsigns must contain 2 to 10 callsigns")
  const calls = list.map(normalizeCallsign)
  const blocks: string[] = []
  for (const call of calls) blocks.push(formatCallsign(call, await fetchCallsign(call)))
  return cap(blocks.join("\n\n"))
}

export async function callsignDistance(opts: { from: string; to: string }): Promise<string> {
  const fromCall = normalizeCallsign(opts.from)
  const toCall = normalizeCallsign(opts.to)
  const fromRaw = await fetchCallsign(fromCall)
  const toRaw = await fetchCallsign(toCall)
  if (fromRaw.status !== "VALID") throw new CallsignError(`${fromCall} is not a valid callsign`)
  if (toRaw.status !== "VALID") throw new CallsignError(`${toCall} is not a valid callsign`)
  const a = locationOf(fromRaw)
  const b = locationOf(toRaw)
  if (!a) throw new CallsignError(`no coordinates for ${fromCall}`)
  if (!b) throw new CallsignError(`no coordinates for ${toCall}`)
  const km = distanceKm(a.lat, a.lon, b.lat, b.lon)
  const mi = km * 0.621371
  const bearing = bearingDeg(a.lat, a.lon, b.lat, b.lon)
  const dir = COMPASS[Math.round(bearing / 22.5) % 16]
  return [
    `Distance: ${fromCall} → ${toCall}`,
    "",
    `Great-circle distance: ${km.toFixed(1)} km (${mi.toFixed(1)} mi)`,
    `Initial bearing: ${bearing.toFixed(1)}° (${dir})`,
    `From: ${a.lat.toFixed(4)}, ${a.lon.toFixed(4)}${a.grid ? ` (grid ${a.grid})` : ""}`,
    `To: ${b.lat.toFixed(4)}, ${b.lon.toFixed(4)}${b.grid ? ` (grid ${b.grid})` : ""}`,
  ].join("\n")
}
