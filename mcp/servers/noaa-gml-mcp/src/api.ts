/**
 * NOAA Global Monitoring Laboratory (GML) greenhouse gas trends.
 * Keyless: plain text data files under https://gml.noaa.gov/webdata/ccgg/trends/
 */
const BASE = "https://gml.noaa.gov/webdata/ccgg/trends/"
const UA = "awesome-servers-mcp/1.0 (noaa-gml-mcp)"
const MAX_TEXT = 18000

export class GmlError extends Error {}

interface GasSeries {
  label: string
  site: string
  units: string
  monthlyPath: string
  annualPath: string
  kind: "co2" | "global"
}

const GASES: Record<string, GasSeries> = {
  co2: {
    label: "Carbon dioxide (CO2)",
    site: "Mauna Loa, Hawaii",
    units: "ppm",
    monthlyPath: "co2/co2_mm_mlo.txt",
    annualPath: "co2/co2_annmean_mlo.txt",
    kind: "co2",
  },
  ch4: {
    label: "Methane (CH4)",
    site: "Global marine surface",
    units: "ppb",
    monthlyPath: "ch4/ch4_mm_gl.txt",
    annualPath: "ch4/ch4_annmean_gl.txt",
    kind: "global",
  },
  n2o: {
    label: "Nitrous oxide (N2O)",
    site: "Global marine surface",
    units: "ppb",
    monthlyPath: "n2o/n2o_mm_gl.txt",
    annualPath: "n2o/n2o_annmean_gl.txt",
    kind: "global",
  },
  sf6: {
    label: "Sulfur hexafluoride (SF6)",
    site: "Global marine surface",
    units: "ppt",
    monthlyPath: "sf6/sf6_mm_gl.txt",
    annualPath: "sf6/sf6_annmean_gl.txt",
    kind: "global",
  },
}

interface MonthlyPoint {
  year: number
  month: number
  decimal: number
  value: number
  uncertainty: number | null
  trend: number | null
  seasonal: number | null
}

interface AnnualPoint {
  year: number
  value: number
  uncertainty: number | null
}

const cache = new Map<string, string>()

export function resetCache(): void {
  cache.clear()
}

async function fetchText(path: string): Promise<string> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit !== undefined) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "text/plain,*/*", "user-agent": UA } })
    if (!res.ok) throw new GmlError(`NOAA GML responded HTTP ${res.status} for ${path}`)
    const text = await res.text()
    if (!text.includes("#")) throw new GmlError(`NOAA GML returned an unexpected file for ${path}`)
    cache.set(url, text)
    return text
  } catch (e) {
    if (e instanceof GmlError) throw e
    if ((e as Error).name === "AbortError") throw new GmlError("NOAA GML request timed out")
    throw new GmlError(`NOAA GML request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function normalizeGas(raw: string): string {
  const gas = (raw ?? "").trim().toLowerCase()
  if (!gas) throw new GmlError("gas must not be empty")
  if (!GASES[gas]) throw new GmlError(`gas must be one of: ${Object.keys(GASES).join(", ")}`)
  return gas
}

function optNumber(raw: string | undefined): number | null {
  if (raw === undefined) return null
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= -9.99) return null
  return n
}

export function parseMonthly(text: string, kind: "co2" | "global"): MonthlyPoint[] {
  const points: MonthlyPoint[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const f = line.split(/\s+/)
    if (f.length < 5) continue
    const year = Number(f[0])
    const month = Number(f[1])
    const decimal = Number(f[2])
    const value = Number(f[3])
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isFinite(value)) continue
    if (kind === "co2") {
      points.push({
        year,
        month,
        decimal,
        value,
        uncertainty: optNumber(f[7]),
        trend: null,
        seasonal: optNumber(f[4]),
      })
    } else {
      points.push({
        year,
        month,
        decimal,
        value,
        uncertainty: optNumber(f[4]),
        trend: optNumber(f[5]),
        seasonal: null,
      })
    }
  }
  if (!points.length) throw new GmlError("NOAA GML monthly file had no data rows")
  points.sort((a, b) => a.year - b.year || a.month - b.month)
  return points
}

export function parseAnnual(text: string): AnnualPoint[] {
  const points: AnnualPoint[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const f = line.split(/\s+/)
    if (f.length < 2) continue
    const year = Number(f[0])
    const value = Number(f[1])
    if (!Number.isInteger(year) || !Number.isFinite(value)) continue
    points.push({ year, value, uncertainty: optNumber(f[2]) })
  }
  if (!points.length) throw new GmlError("NOAA GML annual file had no data rows")
  points.sort((a, b) => a.year - b.year)
  return points
}

async function loadMonthly(gas: string): Promise<{ series: GasSeries; points: MonthlyPoint[] }> {
  const series = GASES[gas]
  const text = await fetchText(series.monthlyPath)
  return { series, points: parseMonthly(text, series.kind) }
}

async function loadAnnual(gas: string): Promise<{ series: GasSeries; points: AnnualPoint[] }> {
  const series = GASES[gas]
  const text = await fetchText(series.annualPath)
  return { series, points: parseAnnual(text) }
}

function fmtMonth(p: MonthlyPoint): string {
  return `${p.year}-${String(p.month).padStart(2, "0")}`
}

function fmtUnc(v: number | null): string {
  return v === null ? "" : ` ± ${v}`
}

function fmtDelta(v: number): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}`
}

export async function listGases(): Promise<string> {
  const lines = ["NOAA GML greenhouse gas trends", ""]
  for (const gas of Object.keys(GASES)) {
    const { series, points } = await loadMonthly(gas)
    const { points: annual } = await loadAnnual(gas)
    const last = points[points.length - 1]
    const lastAnnual = annual[annual.length - 1]
    lines.push(
      `${gas} — ${series.label} — ${series.site} (${series.units}) — latest monthly ${fmtMonth(last)} ${last.value}${series.units ? ` ${series.units}` : ""} — latest annual ${lastAnnual.year} ${lastAnnual.value} ${series.units}`
    )
  }
  lines.push("", "Call latest, monthly, or annual with a gas key: co2, ch4, n2o, sf6.")
  return cap(lines.join("\n"))
}

export async function latest(opts: { gas: string }): Promise<string> {
  const gas = normalizeGas(opts.gas)
  const { series, points } = await loadMonthly(gas)
  const { points: annual } = await loadAnnual(gas)
  const last = points[points.length - 1]
  const prev = points.length > 1 ? points[points.length - 2] : null
  const yearAgo = points.find((p) => p.year === last.year - 1 && p.month === last.month) ?? null
  const lastAnnual = annual[annual.length - 1]

  const lines = [`${gas.toUpperCase()} — ${series.label} — ${series.site} (${series.units})`]
  let detail = `Latest monthly: ${fmtMonth(last)} — ${last.value} ${series.units}${fmtUnc(last.uncertainty)}`
  if (last.seasonal !== null) detail += ` (seasonally adjusted ${last.seasonal} ${series.units})`
  if (last.trend !== null) detail += ` (trend ${last.trend} ${series.units})`
  lines.push(detail)
  if (prev) {
    lines.push(`Change vs previous month (${fmtMonth(prev)}): ${fmtDelta(last.value - prev.value)} ${series.units}`)
  }
  if (yearAgo) {
    lines.push(
      `Change vs same month last year (${fmtMonth(yearAgo)}): ${fmtDelta(last.value - yearAgo.value)} ${series.units}`
    )
  } else {
    lines.push(`Change vs same month last year: n/a (no ${last.year - 1}-${String(last.month).padStart(2, "0")} value)`)
  }
  lines.push(`Latest annual mean: ${lastAnnual.year} — ${lastAnnual.value} ${series.units}${fmtUnc(lastAnnual.uncertainty)}`)
  lines.push("", "Source: NOAA Global Monitoring Laboratory, https://gml.noaa.gov/ccgg/trends/")
  return cap(lines.join("\n"))
}

export async function monthly(opts: { gas: string; months?: number }): Promise<string> {
  const gas = normalizeGas(opts.gas)
  const months = opts.months ?? 12
  if (!Number.isInteger(months) || months < 1 || months > 240) throw new GmlError("months must be an integer between 1 and 240")
  const { series, points } = await loadMonthly(gas)
  const shown = points.slice(-months)
  const lines = [
    `${gas.toUpperCase()} — ${series.label} — monthly values (${series.units}) — ${series.site}`,
    `Showing last ${shown.length} of ${points.length} months.`,
    "",
  ]
  for (const p of shown) {
    let line = `- ${fmtMonth(p)} — ${p.value} ${series.units}${fmtUnc(p.uncertainty)}`
    if (p.seasonal !== null) line += ` — seasonally adjusted ${p.seasonal}`
    if (p.trend !== null) line += ` — trend ${p.trend}`
    lines.push(line)
  }
  lines.push("", "Source: NOAA Global Monitoring Laboratory, https://gml.noaa.gov/ccgg/trends/")
  return cap(lines.join("\n"))
}

export async function annual(opts: { gas: string; years?: number }): Promise<string> {
  const gas = normalizeGas(opts.gas)
  const years = opts.years ?? 10
  if (!Number.isInteger(years) || years < 1 || years > 100) throw new GmlError("years must be an integer between 1 and 100")
  const { series, points } = await loadAnnual(gas)
  const shown = points.slice(-years)
  const lines = [
    `${gas.toUpperCase()} — ${series.label} — annual means (${series.units}) — ${series.site}`,
    `Showing last ${shown.length} of ${points.length} years.`,
    "",
  ]
  for (const p of shown) {
    lines.push(`- ${p.year} — ${p.value} ${series.units}${fmtUnc(p.uncertainty)}`)
  }
  lines.push("", "Source: NOAA Global Monitoring Laboratory, https://gml.noaa.gov/ccgg/trends/")
  return cap(lines.join("\n"))
}
