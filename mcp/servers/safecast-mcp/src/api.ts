/**
 * Safecast API (crowd-sourced environmental radiation readings).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Docs: https://api.safecast.org/
 * Endpoints:
 *   GET https://api.safecast.org/measurements.json?per_page=&page=&since=&until=&device_id=
 *   GET https://api.safecast.org/devices.json
 */
const BASE = "https://api.safecast.org"
const UA = "awesome-servers-mcp/1.0 (safecast-mcp)"
const MAX_TEXT = 18000

export class SafecastError extends Error {}

interface Measurement {
  id?: number
  value?: number
  unit?: string
  captured_at?: string
  latitude?: number
  longitude?: number
  device_id?: number | null
  location_name?: string | null
}

interface Device {
  id?: number
  manufacturer?: string
  model?: string
  sensor?: string
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson<T>(url: string): Promise<T> {
  const hit = cache.get(url)
  if (hit !== undefined) return hit as T
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    const text = await res.text()
    if (!res.ok) throw new SafecastError(`Safecast responded HTTP ${res.status}`)
    let data: T
    try {
      data = JSON.parse(text) as T
    } catch {
      throw new SafecastError("Safecast returned invalid JSON")
    }
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof SafecastError) throw e
    if ((e as Error).name === "AbortError") throw new SafecastError("Safecast request timed out")
    throw new SafecastError(`Safecast request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function checkDate(raw: string, name: string): string {
  const s = raw.trim()
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z?)?$/.test(s) || Number.isNaN(Date.parse(s))) {
    throw new SafecastError(`${name} must be an ISO date (YYYY-MM-DD) or datetime`)
  }
  return s
}

function coord(v?: number): string {
  return typeof v === "number" && Number.isFinite(v) ? v.toFixed(5) : "?"
}

function fmtRows(items: Measurement[]): string[] {
  return items.map((m) => {
    const value = typeof m.value === "number" && Number.isFinite(m.value) ? `${m.value} ${m.unit ?? ""}`.trim() : "n/a"
    return `#${m.id ?? "?"} — ${m.captured_at ?? "?"} — ${value} — ${coord(m.latitude)}, ${coord(m.longitude)} — device ${m.device_id ?? "n/a"}`
  })
}

export async function listMeasurements(opts: {
  since?: string
  until?: string
  device_id?: number
  per_page?: number
  page?: number
}): Promise<string> {
  const since = opts.since !== undefined ? checkDate(opts.since, "since") : undefined
  const until = opts.until !== undefined ? checkDate(opts.until, "until") : undefined
  if (since !== undefined && until !== undefined && Date.parse(since) > Date.parse(until)) {
    throw new SafecastError("since must not be after until")
  }
  const deviceId = opts.device_id
  if (deviceId !== undefined && (!Number.isInteger(deviceId) || deviceId < 1)) {
    throw new SafecastError("device_id must be a positive integer")
  }
  const perPage = opts.per_page ?? 20
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) throw new SafecastError("per_page must be an integer between 1 and 100")
  const page = opts.page ?? 1
  if (!Number.isInteger(page) || page < 1) throw new SafecastError("page must be a positive integer")
  const params = new URLSearchParams()
  params.set("per_page", String(perPage))
  params.set("page", String(page))
  if (since !== undefined) params.set("since", since)
  if (until !== undefined) params.set("until", until)
  if (deviceId !== undefined) params.set("device_id", String(deviceId))
  const data = await getJson<unknown>(`${BASE}/measurements.json?${params.toString()}`)
  if (!Array.isArray(data)) throw new SafecastError("Safecast returned invalid measurement data")
  const items = data as Measurement[]
  if (!items.length) return "No Safecast measurements found for those filters."
  const filters = [deviceId !== undefined ? `device ${deviceId}` : "", since ? `since ${since}` : "", until ? `until ${until}` : ""]
    .filter(Boolean)
    .join(", ")
  const lines = [
    `Safecast measurements — ${items.length} reading${items.length === 1 ? "" : "s"} (page ${page}${filters ? `, ${filters}` : ""})`,
    "",
    ...fmtRows(items),
    "",
    "Use recent_measurements for the latest readings. Readings come from Safecast contributors.",
  ]
  return cap(lines.join("\n"))
}

export async function recentMeasurements(opts: { hours?: number; unit?: string; limit?: number }): Promise<string> {
  const hours = opts.hours ?? 24
  if (!Number.isFinite(hours) || hours < 1 || hours > 720) throw new SafecastError("hours must be between 1 and 720")
  const unitRaw = (opts.unit ?? "").trim()
  if (unitRaw.length > 20) throw new SafecastError("unit must be 20 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new SafecastError("limit must be an integer between 1 and 100")
  const now = Date.now()
  const sinceMs = now - hours * 3600 * 1000
  const sinceIso = new Date(sinceMs).toISOString()
  const params = new URLSearchParams()
  params.set("per_page", "100")
  params.set("page", "1")
  params.set("since", sinceIso)
  const data = await getJson<unknown>(`${BASE}/measurements.json?${params.toString()}`)
  if (!Array.isArray(data)) throw new SafecastError("Safecast returned invalid measurement data")
  const unit = unitRaw.toLowerCase()
  const upperMs = now + 3600 * 1000
  const valid = (data as Measurement[]).filter((m) => {
    if (typeof m.captured_at !== "string") return false
    const t = Date.parse(m.captured_at)
    if (Number.isNaN(t) || t < sinceMs || t > upperMs) return false
    if (unit && (m.unit ?? "").toLowerCase() !== unit) return false
    return true
  })
  if (!valid.length) {
    return `No Safecast readings found in the last ${hours} hour${hours === 1 ? "" : "s"}${unitRaw ? ` with unit "${unitRaw}"` : ""}.`
  }
  const shown = valid.slice(0, limit)
  const lines = [
    `Safecast recent readings — last ${hours}h${unitRaw ? `, unit ${unitRaw}` : ""}, showing ${shown.length}${valid.length > shown.length ? ` of ${valid.length}` : ""} valid readings`,
    "",
    ...fmtRows(shown),
    "",
    "Readings come from Safecast contributors. Check the Safecast map to confirm device placement.",
  ]
  return cap(lines.join("\n"))
}

export async function listDevices(): Promise<string> {
  const data = await getJson<unknown>(`${BASE}/devices.json`)
  if (!Array.isArray(data)) throw new SafecastError("Safecast returned invalid device data")
  const devices = data as Device[]
  if (!devices.length) throw new SafecastError("Safecast returned no devices")
  const lines = [`Safecast devices — ${devices.length}`, ""]
  for (const d of devices) {
    lines.push(`#${d.id ?? "?"} — ${d.manufacturer ?? "?"} ${d.model ?? "?"}`.trim() + ` — sensor ${d.sensor ?? "?"}`)
  }
  lines.push("", "Use a device id with list_measurements to see readings from one device.")
  return cap(lines.join("\n"))
}
