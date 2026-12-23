/**
 * NASA DSN Now — live Deep Space Network antenna and spacecraft status.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Feed: https://eyes.nasa.gov/dsn/data/dsn.xml
 */
const URL = "https://eyes.nasa.gov/dsn/data/dsn.xml"
const UA = "awesome-servers-mcp/1.0 (nasa-dsn-mcp)"
const MAX_TEXT = 18000

export class DsnError extends Error {}

interface DsnSignal {
  active: boolean
  signalType: string
  dataRate: number
  frequency: number
  band: string
  power: number
  spacecraft: string
  spacecraftId: string
}

interface DsnTarget {
  name: string
  id: string
  uplegRange: number
  downlegRange: number
  rtlt: number
}

interface DsnDish {
  name: string
  station: string
  stationName: string
  azimuthAngle: number
  elevationAngle: number
  windSpeed: number | null
  activity: string
  upSignals: DsnSignal[]
  downSignals: DsnSignal[]
  targets: DsnTarget[]
}

interface DsnStation {
  name: string
  friendlyName: string
  timeUTC: number
  timeZoneOffset: number
  dishes: DsnDish[]
}

export interface DsnSnapshot {
  timestamp: number
  stations: DsnStation[]
  dishes: DsnDish[]
}

let cached: DsnSnapshot | null = null

export function resetCache(): void {
  cached = null
}

function parseAttrs(fragment: string): Record<string, string> {
  const out: Record<string, string> = {}
  const re = /([A-Za-z0-9_:-]+)="([^"]*)"/g
  let m: RegExpExecArray | null
  while ((m = re.exec(fragment))) out[m[1]] = m[2]
  return out
}

function num(raw: string | undefined, fallback = 0): number {
  if (raw === undefined || raw.trim() === "") return fallback
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallback
}

function toSignal(a: Record<string, string>): DsnSignal {
  return {
    active: a.active === "true",
    signalType: a.signalType ?? "none",
    dataRate: num(a.dataRate, -1),
    frequency: num(a.frequency, 0),
    band: a.band ?? "",
    power: num(a.power, 0),
    spacecraft: a.spacecraft ?? "?",
    spacecraftId: a.spacecraftID ?? a.spacecraftId ?? "",
  }
}

export function parseDsnXml(xml: string): DsnSnapshot {
  if (!/<dsn[\s>]/.test(xml)) throw new DsnError("DSN feed did not return DSN XML")
  const ts = xml.match(/<timestamp>\s*(\d+)\s*<\/timestamp>/)
  const timestamp = ts ? Number(ts[1]) : 0
  const stations: DsnStation[] = []
  const dishes: DsnDish[] = []
  let station: DsnStation | null = null
  let dish: DsnDish | null = null
  const tagRe = /<(station|dish|upSignal|downSignal|target)\b([^>]*)>/g
  let m: RegExpExecArray | null
  while ((m = tagRe.exec(xml))) {
    const tag = m[1]
    const a = parseAttrs(m[2])
    if (tag === "station") {
      station = {
        name: a.name ?? "?",
        friendlyName: a.friendlyName || a.name || "?",
        timeUTC: num(a.timeUTC),
        timeZoneOffset: num(a.timeZoneOffset),
        dishes: [],
      }
      stations.push(station)
      dish = null
    } else if (tag === "dish") {
      if (!station) throw new DsnError("DSN feed has a dish before any station")
      const parsed: DsnDish = {
        name: a.name ?? "?",
        station: station.name,
        stationName: station.friendlyName,
        azimuthAngle: num(a.azimuthAngle),
        elevationAngle: num(a.elevationAngle),
        windSpeed: a.windSpeed === undefined || a.windSpeed === "" ? null : num(a.windSpeed),
        activity: a.activity ?? "",
        upSignals: [],
        downSignals: [],
        targets: [],
      }
      dish = parsed
      station.dishes.push(parsed)
      dishes.push(parsed)
    } else if (!dish) {
      continue
    } else if (tag === "upSignal") {
      dish.upSignals.push(toSignal(a))
    } else if (tag === "downSignal") {
      dish.downSignals.push(toSignal(a))
    } else if (tag === "target") {
      dish.targets.push({
        name: a.name ?? "?",
        id: a.id ?? "",
        uplegRange: num(a.uplegRange, -1),
        downlegRange: num(a.downlegRange, -1),
        rtlt: num(a.rtlt, -1),
      })
    }
  }
  if (!stations.length) throw new DsnError("DSN feed had no stations")
  return { timestamp, stations, dishes }
}

async function getSnapshot(): Promise<DsnSnapshot> {
  if (cached) return cached
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(URL, { signal: ctrl.signal, headers: { accept: "application/xml,text/xml,*/*", "user-agent": UA } })
    if (!res.ok) throw new DsnError(`DSN responded HTTP ${res.status}`)
    const xml = await res.text()
    const snap = parseDsnXml(xml)
    cached = snap
    return snap
  } catch (e) {
    if (e instanceof DsnError) throw e
    if ((e as Error).name === "AbortError") throw new DsnError("DSN request timed out")
    throw new DsnError(`DSN request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function fmtTime(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return "unknown"
  const d = new Date(ms)
  return Number.isNaN(d.getTime()) ? "unknown" : d.toISOString().replace(/\.\d{3}Z$/, "Z")
}

function fmtRate(bps: number): string {
  if (!Number.isFinite(bps) || bps < 0) return "n/a"
  if (bps >= 1e9) return `${(bps / 1e9).toFixed(2)} Gbps`
  if (bps >= 1e6) return `${(bps / 1e6).toFixed(2)} Mbps`
  if (bps >= 1e3) return `${(bps / 1e3).toFixed(2)} kbps`
  return `${bps} bps`
}

function fmtBand(band: string): string {
  return band ? `${band} band` : "unknown band"
}

function spacecraftTargets(d: DsnDish): DsnTarget[] {
  return d.targets.filter((t) => t.id !== "99" && t.name !== "DSN")
}

function ratesFor(d: DsnDish, spacecraft: string): { down: number; up: number } {
  let down = 0
  let up = 0
  for (const s of d.downSignals) if (s.active && s.spacecraft === spacecraft && s.dataRate > 0) down += s.dataRate
  for (const s of d.upSignals) if (s.active && s.spacecraft === spacecraft && s.dataRate > 0) up += s.dataRate
  return { down, up }
}

interface CraftInfo {
  name: string
  id: string
  dishes: DsnDish[]
}

function collectCraft(snap: DsnSnapshot): CraftInfo[] {
  const map = new Map<string, CraftInfo>()
  for (const d of snap.dishes) {
    for (const t of spacecraftTargets(d)) {
      let info = map.get(t.name)
      if (!info) {
        info = { name: t.name, id: t.id, dishes: [] }
        map.set(t.name, info)
      }
      if (!info.dishes.includes(d)) info.dishes.push(d)
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export async function listStations(): Promise<string> {
  const snap = await getSnapshot()
  const lines = [`NASA DSN Now — snapshot ${fmtTime(snap.timestamp)}`, ""]
  for (const st of snap.stations) {
    const tracking = st.dishes.filter((d) => spacecraftTargets(d).length > 0).length
    lines.push(`${st.friendlyName} (${st.name}) — ${st.dishes.length} dishes, ${tracking} tracking`)
    for (const d of st.dishes) {
      const targets = spacecraftTargets(d)
      if (!targets.length) {
        lines.push(`- ${d.name} — no spacecraft — ${d.activity || "idle"}`)
        continue
      }
      const parts = targets.map((t) => {
        const r = ratesFor(d, t.name)
        return `${t.name} down ${fmtRate(r.down)} up ${fmtRate(r.up)}`
      })
      lines.push(`- ${d.name} — ${parts.join("; ")} — ${d.activity || "active"}`)
    }
    lines.push("")
  }
  lines.push("Call get_dish with a dish name, list_spacecraft, or get_spacecraft for details.")
  return cap(lines.join("\n"))
}

function normalizeDish(raw: string): string {
  const name = (raw ?? "").trim().toUpperCase()
  if (!name) throw new DsnError("dish_name must not be empty")
  if (!/^DSS\d{2}$/.test(name)) throw new DsnError("dish_name must look like DSS26 (DSS plus two digits)")
  return name
}

export async function getDish(opts: { dish_name: string }): Promise<string> {
  const name = normalizeDish(opts.dish_name)
  const snap = await getSnapshot()
  const d = snap.dishes.find((x) => x.name.toUpperCase() === name)
  if (!d) {
    const names = snap.dishes.map((x) => x.name).join(", ")
    throw new DsnError(`DSN dish ${name} not found. Known dishes: ${names}`)
  }
  const lines = [`# ${d.name} — ${d.stationName} (${d.station})`]
  lines.push(`Activity: ${d.activity || "n/a"}`)
  lines.push(
    `Pointing: azimuth ${d.azimuthAngle}°, elevation ${d.elevationAngle}° — wind ${d.windSpeed === null ? "n/a" : d.windSpeed}`
  )
  const targets = spacecraftTargets(d)
  lines.push(`Spacecraft: ${targets.length ? targets.map((t) => `${t.name} (id ${t.id})`).join(", ") : "none"}`)
  const rangeLines: string[] = []
  for (const t of targets) {
    const bits: string[] = []
    if (t.uplegRange > 0) bits.push(`upleg ${t.uplegRange} km`)
    if (t.downlegRange > 0) bits.push(`downleg ${t.downlegRange} km`)
    if (t.rtlt > 0) bits.push(`RTLT ${t.rtlt} s`)
    if (bits.length) rangeLines.push(`- ${t.name}: ${bits.join(", ")}`)
  }
  if (rangeLines.length) lines.push("Ranges:", ...rangeLines)
  const sigs = [
    ...d.downSignals.map((s) => ({ dir: "downlink", s })),
    ...d.upSignals.map((s) => ({ dir: "uplink", s })),
  ]
  lines.push("", `Signals (${sigs.length}):`)
  if (!sigs.length) lines.push("- none")
  for (const { dir, s } of sigs) {
    const state = s.active ? "active" : "inactive"
    const freq = s.frequency > 0 ? `, frequency ${s.frequency} Hz` : ""
    lines.push(
      `- ${dir} — ${s.spacecraft} — ${state}, ${s.signalType}, ${fmtBand(s.band)}, ${fmtRate(s.dataRate)}, power ${s.power} dBW${freq}`
    )
  }
  lines.push("", "Source: https://eyes.nasa.gov/apps/dsn-now/dsn.html")
  return cap(lines.join("\n"))
}

export async function listSpacecraft(): Promise<string> {
  const snap = await getSnapshot()
  const craft = collectCraft(snap)
  const lines = [`NASA DSN Now — spacecraft (snapshot ${fmtTime(snap.timestamp)})`, ""]
  if (!craft.length) {
    lines.push("No spacecraft are being tracked right now.")
    return lines.join("\n")
  }
  for (const c of craft) {
    const dishDesc = c.dishes.map((d) => {
      const r = ratesFor(d, c.name)
      return `${d.name} (${d.stationName}) down ${fmtRate(r.down)}, up ${fmtRate(r.up)}`
    })
    lines.push(`${c.name} (id ${c.id}) — ${dishDesc.join("; ")}`)
  }
  lines.push("", "Call get_spacecraft with a name for full signal details.")
  return cap(lines.join("\n"))
}

export async function getSpacecraft(opts: { name: string }): Promise<string> {
  const raw = (opts.name ?? "").trim()
  if (!raw) throw new DsnError("name must not be empty")
  if (raw.length > 40) throw new DsnError("name must be 40 characters or fewer")
  if (!/^[A-Za-z0-9 _()+.-]+$/.test(raw)) {
    throw new DsnError("name may only contain letters, digits, spaces and _()+.-")
  }
  const snap = await getSnapshot()
  const craft = collectCraft(snap)
  const lower = raw.toLowerCase()
  const exact = craft.filter((c) => c.name.toLowerCase() === lower)
  const matches = exact.length ? exact : craft.filter((c) => c.name.toLowerCase().includes(lower))
  if (!matches.length) {
    throw new DsnError(
      `Spacecraft "${raw}" is not tracked right now. Tracked: ${craft.map((c) => c.name).join(", ") || "none"}`
    )
  }
  const lines: string[] = []
  for (const c of matches) {
    lines.push(`# ${c.name} (target id ${c.id})`)
    for (const d of c.dishes) {
      const sigs = [
        ...d.downSignals.filter((s) => s.spacecraft === c.name).map((s) => ({ dir: "downlink", s })),
        ...d.upSignals.filter((s) => s.spacecraft === c.name).map((s) => ({ dir: "uplink", s })),
      ]
      lines.push(`${d.name} — ${d.stationName} — ${d.activity || "n/a"}`)
      if (!sigs.length) lines.push("  - no signals listed")
      for (const { dir, s } of sigs) {
        const state = s.active ? "active" : "inactive"
        const freq = s.frequency > 0 ? `, frequency ${s.frequency} Hz` : ""
        lines.push(
          `  - ${dir} — ${state}, ${s.signalType}, ${fmtBand(s.band)}, ${fmtRate(s.dataRate)}, power ${s.power} dBW${freq}`
        )
      }
      for (const t of spacecraftTargets(d).filter((x) => x.name === c.name)) {
        const bits: string[] = []
        if (t.uplegRange > 0) bits.push(`upleg ${t.uplegRange} km`)
        if (t.downlegRange > 0) bits.push(`downleg ${t.downlegRange} km`)
        if (t.rtlt > 0) bits.push(`RTLT ${t.rtlt} s`)
        if (bits.length) lines.push(`  - range: ${bits.join(", ")}`)
      }
    }
    lines.push("")
  }
  return cap(lines.join("\n"))
}
