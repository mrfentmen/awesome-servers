/**
 * Gravitational Wave Open Science Center (GWOSC) event API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://gwosc.org/eventapi/json/allevents/
 *   https://gwosc.org/eventapi/json/<catalog>/<event>/<version>
 */
const ALL_EVENTS = "https://gwosc.org/eventapi/json/allevents/"
const UA = "awesome-servers-mcp/1.0 (gwosc-mcp)"
const MAX_TEXT = 18000

export class GwoscError extends Error {}

interface GwEvent {
  commonName?: string
  version?: number
  "catalog.shortName"?: string
  GPS?: number
  reference?: string
  jsonurl?: string
  gracedb_id?: string
  mass_1_source?: number | null
  mass_1_source_lower?: number | null
  mass_1_source_upper?: number | null
  mass_2_source?: number | null
  total_mass_source?: number | null
  total_mass_source_lower?: number | null
  total_mass_source_upper?: number | null
  chirp_mass_source?: number | null
  chirp_mass?: number | null
  network_matched_filter_snr?: number | null
  luminosity_distance?: number | null
  luminosity_distance_lower?: number | null
  luminosity_distance_upper?: number | null
  redshift?: number | null
  chi_eff?: number | null
  far?: number | null
  far_lower?: number | null
  far_upper?: number | null
}

interface EventsResponse {
  events?: Record<string, GwEvent>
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
    if (!res.ok) throw new GwoscError(`GWOSC responded HTTP ${res.status}`)
    const data = (await res.json()) as T
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof GwoscError) throw e
    if ((e as Error).name === "AbortError") throw new GwoscError("GWOSC request timed out")
    throw new GwoscError(`GWOSC request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function loadEvents(): Promise<GwEvent[]> {
  const data = await getJson<EventsResponse>(ALL_EVENTS)
  if (!data || !data.events || typeof data.events !== "object") throw new GwoscError("GWOSC returned invalid event data")
  return Object.values(data.events).filter((e) => e && typeof e === "object")
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function catalogOf(e: GwEvent): string {
  return e["catalog.shortName"] ?? "unknown"
}

function num(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? String(value) : "n/a"
}

function withErr(value: number | null | undefined, lower?: number | null, upper?: number | null, unit = ""): string {
  const base = num(value)
  if (base === "n/a") return "n/a"
  let text = base
  if (typeof lower === "number" || typeof upper === "number") {
    text += ` (${typeof lower === "number" ? lower : "?"}/${typeof upper === "number" ? `+${upper}` : "?"})`
  }
  return unit ? `${text} ${unit}` : text
}

function utcApprox(gps: number | undefined): string {
  if (typeof gps !== "number" || !Number.isFinite(gps)) return "n/a"
  const ms = (gps + 315964800) * 1000
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return "n/a"
  return `${d.toISOString().slice(0, 19)}Z`
}

export async function listCatalogs(): Promise<string> {
  const events = await loadEvents()
  const counts = new Map<string, number>()
  for (const e of events) {
    const cat = catalogOf(e)
    counts.set(cat, (counts.get(cat) ?? 0) + 1)
  }
  const sorted = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  const lines = [`GWOSC catalogs — ${sorted.length} catalogs, ${events.length} events`, ""]
  for (const [cat, count] of sorted) lines.push(`${cat} — ${count} event${count === 1 ? "" : "s"}`)
  lines.push("", "Use a catalog name with list_events to filter, or get_event with an event name.")
  return cap(lines.join("\n"))
}

export async function listEvents(opts: { catalog?: string; search?: string; limit?: number }): Promise<string> {
  const catalogRaw = (opts.catalog ?? "").trim()
  const searchRaw = (opts.search ?? "").trim()
  if (catalogRaw.length > 60) throw new GwoscError("catalog must be 60 characters or fewer")
  if (searchRaw.length > 60) throw new GwoscError("search must be 60 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new GwoscError("limit must be an integer between 1 and 100")
  const catalog = catalogRaw.toLowerCase()
  const search = searchRaw.toLowerCase()
  const events = await loadEvents()
  const matched = events
    .filter((e) => {
      if (!e.commonName) return false
      if (catalog && !catalogOf(e).toLowerCase().includes(catalog)) return false
      if (search) {
        const hay = `${e.commonName} ${e.gracedb_id ?? ""} ${catalogOf(e)}`.toLowerCase()
        if (!hay.includes(search)) return false
      }
      return true
    })
    .sort((a, b) => (b.GPS ?? -Infinity) - (a.GPS ?? -Infinity))
  if (!matched.length) {
    const filters = [catalogRaw ? `catalog "${catalogRaw}"` : "", searchRaw ? `search "${searchRaw}"` : ""].filter(Boolean).join(" and ")
    return `No GWOSC events match ${filters || "the filters"}. Call list_catalogs to see all catalogs and counts.`
  }
  const shown = matched.slice(0, limit)
  const filters = [catalogRaw ? `catalog~"${catalogRaw}"` : "", searchRaw ? `search~"${searchRaw}"` : ""].filter(Boolean).join(", ")
  const lines = [
    `GWOSC events — ${matched.length} match${matched.length === 1 ? "" : "es"} of ${events.length}${filters ? ` (${filters})` : ""}${matched.length > shown.length ? `, showing newest ${shown.length}` : ""}`,
    "",
  ]
  for (const e of shown) {
    lines.push(
      `${e.commonName} — ${catalogOf(e)} — GPS ${num(e.GPS)} (${utcApprox(e.GPS)} UTC approx) — masses ${num(e.mass_1_source)}+${num(e.mass_2_source)} Msun (total ${num(e.total_mass_source)}, chirp ${num(e.chirp_mass_source ?? e.chirp_mass)}) — SNR ${num(e.network_matched_filter_snr)} — distance ${num(e.luminosity_distance)} Mpc`
    )
  }
  lines.push("", "Call get_event with an event name for full details. UTC times are converted from GPS seconds and are approximate.")
  return cap(lines.join("\n"))
}

export async function getEvent(opts: { name: string }): Promise<string> {
  const raw = (opts.name ?? "").trim()
  if (!raw) throw new GwoscError("name must not be empty")
  if (raw.length > 60 || !/^[A-Za-z0-9_.+-]+$/.test(raw)) throw new GwoscError("name must be 1-60 letters, digits or . _ + -")
  const events = await loadEvents()
  const lower = raw.toLowerCase()
  const found = events.find((e) => (e.commonName ?? "").toLowerCase() === lower)
  if (!found) throw new GwoscError(`unknown GWOSC event "${raw}"; use list_events to find event names`)
  let merged: GwEvent = found
  if (typeof found.jsonurl === "string" && found.jsonurl.startsWith("https://gwosc.org/")) {
    const detail = await getJson<EventsResponse>(found.jsonurl)
    const first = detail.events && typeof detail.events === "object" ? Object.values(detail.events)[0] : undefined
    if (first && typeof first === "object") merged = { ...found, ...first }
  }
  const name = merged.commonName ?? raw
  const lines = [`# ${name}`]
  lines.push(`Catalog: ${catalogOf(merged)}`)
  lines.push(`Detected: GPS ${num(merged.GPS)} (${utcApprox(merged.GPS)} UTC approx)`)
  if (merged.gracedb_id) lines.push(`GraceDB ID: ${merged.gracedb_id}`)
  lines.push(
    `Source masses: ${withErr(merged.mass_1_source, merged.mass_1_source_lower, merged.mass_1_source_upper, "Msun")} + ${withErr(merged.mass_2_source, undefined, undefined, "Msun")}`
  )
  lines.push(`Total source mass: ${withErr(merged.total_mass_source, merged.total_mass_source_lower, merged.total_mass_source_upper, "Msun")}`)
  lines.push(`Chirp mass: ${num(merged.chirp_mass_source ?? merged.chirp_mass)} Msun`)
  lines.push(`Network matched-filter SNR: ${num(merged.network_matched_filter_snr)}`)
  lines.push(
    `Luminosity distance: ${withErr(merged.luminosity_distance, merged.luminosity_distance_lower, merged.luminosity_distance_upper, "Mpc")}`
  )
  lines.push(`Redshift: ${num(merged.redshift)}`)
  lines.push(`Effective inspiral spin: ${num(merged.chi_eff)}`)
  lines.push(`False alarm rate: ${withErr(merged.far, merged.far_lower, merged.far_upper)}`)
  if (merged.jsonurl) lines.push(`Source: ${merged.jsonurl}`)
  lines.push("", "UTC times are converted from GPS seconds and are approximate.")
  return cap(lines.join("\n"))
}
