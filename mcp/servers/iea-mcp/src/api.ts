/**
 * International Energy Agency (IEA) energy statistics.
 * Keyless: no signup, no API key, no environment variables.
 *
 * API: https://api.iea.org/stats?series=<SERIES>&countries=<COUNTRY>[&startYear=..][&endYear=..]
 */
const UA = "awesome-servers-mcp/1.0 (iea-mcp)"
const BASE = "https://api.iea.org/stats"
const MAX_TEXT = 18000

export class IeaError extends Error {}

export const SERIES: { code: string; name: string }[] = [
  { code: "BALANCES", name: "World energy balances" },
  { code: "OIL", name: "Oil statistics" },
  { code: "GAS", name: "Natural gas statistics" },
  { code: "RENEWABLES", name: "Renewables statistics" },
  { code: "PRICES", name: "Energy prices" },
  { code: "CO2", name: "CO2 emissions from fuel combustion" },
]

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export interface IeaRecord {
  year: string
  country: string
  short: string
  flow: string
  flowLabel: string
  flowOrder: number
  product: string
  productLabel: string
  productOrder: number
  value: number
  units: string
}

async function getJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(40000),
    })
  } catch (e) {
    throw new IeaError(`IEA request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  let data: unknown = null
  try {
    data = JSON.parse(body)
  } catch {
    data = null
  }
  if (!res.ok) {
    let msg = ""
    if (data && typeof data === "object" && "message" in data) msg = String((data as { message: unknown }).message)
    else if (typeof data === "string") msg = data
    throw new IeaError(`IEA responded HTTP ${res.status}${msg ? `: ${msg.slice(0, 200)}` : ""}`)
  }
  if (data === null) throw new IeaError("IEA returned invalid JSON")
  return data
}

export function parseRecords(payload: unknown): IeaRecord[] {
  if (!Array.isArray(payload)) {
    const msg =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message: unknown }).message)
        : typeof payload === "string"
          ? payload
          : "unexpected response"
    throw new IeaError(`IEA API error: ${msg.slice(0, 200)}`)
  }
  const out: IeaRecord[] = []
  for (const item of payload) {
    if (typeof item !== "object" || item === null) continue
    const o = item as Record<string, unknown>
    const value = num(o.value)
    const year = str(o.year)
    const flowLabel = str(o.flowLabel)
    if (value === null || !year || !flowLabel) continue
    out.push({
      year,
      country: str(o.country),
      short: str(o.short),
      flow: str(o.flow),
      flowLabel,
      flowOrder: num(o.flowOrder) ?? 0,
      product: str(o.product),
      productLabel: str(o.productLabel),
      productOrder: num(o.productOrder) ?? 0,
      value,
      units: str(o.units),
    })
  }
  if (out.length === 0) throw new IeaError("IEA API returned no numeric data rows for this query")
  return out
}

export function listSeries(): string {
  const lines = SERIES.map((s) => `- ${s.code}: ${s.name}`)
  return `IEA — available statistical series (${SERIES.length})\n${lines.join("\n")}`
}

export async function energyData(
  series: string,
  country: string,
  startYear?: number,
  endYear?: number,
  flow?: string,
  product?: string,
  limit = 100
): Promise<string> {
  const s = series.trim().toUpperCase()
  if (!SERIES.some((x) => x.code === s)) {
    throw new IeaError(`Unknown IEA series "${series}". Valid series: ${SERIES.map((x) => x.code).join(", ")}`)
  }
  const c = country.trim()
  if (!/^[A-Za-z0-9 _+.,-]{1,60}$/.test(c)) throw new IeaError("country must be an IEA country or region code such as USA, CHN or OECD")
  for (const [label, val] of [["start_year", startYear], ["end_year", endYear]] as const) {
    if (val !== undefined && (!Number.isInteger(val) || val < 1960 || val > 2100)) {
      throw new IeaError(`${label} must be an integer from 1960 to 2100`)
    }
  }
  if (startYear !== undefined && endYear !== undefined && startYear > endYear) {
    throw new IeaError("start_year must not be after end_year")
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new IeaError("limit must be an integer from 1 to 500")
  const params = new URLSearchParams({ series: s, countries: c })
  if (startYear !== undefined) params.set("startYear", String(startYear))
  if (endYear !== undefined) params.set("endYear", String(endYear))
  const rows = parseRecords(await getJson(`${BASE}?${params.toString()}`))
  const fq = (flow ?? "").trim().toLowerCase()
  const pq = (product ?? "").trim().toLowerCase()
  const filtered = rows.filter(
    (r) =>
      (!fq || r.flow.toLowerCase().includes(fq) || r.flowLabel.toLowerCase().includes(fq)) &&
      (!pq || r.product.toLowerCase().includes(pq) || r.productLabel.toLowerCase().includes(pq))
  )
  if (filtered.length === 0) {
    throw new IeaError(
      `No IEA ${s} rows for ${c} match${fq ? ` flow "${flow}"` : ""}${pq ? ` product "${product}"` : ""}${startYear || endYear ? ` in the requested years` : ""}`
    )
  }
  filtered.sort(
    (a, b) =>
      Number(a.year) - Number(b.year) ||
      a.flowLabel.localeCompare(b.flowLabel) ||
      a.productLabel.localeCompare(b.productLabel) ||
      a.flowOrder - b.flowOrder ||
      a.productOrder - b.productOrder
  )
  const shown = filtered.slice(0, limit)
  const lines = shown.map(
    (r) =>
      `- ${r.year} | ${r.flowLabel}${r.productLabel ? ` [${r.productLabel}]` : ""}: ${r.value}${r.units ? ` ${r.units}` : ""}`
  )
  const years = startYear !== undefined || endYear !== undefined ? ` (${startYear ?? "…"}–${endYear ?? "…"})` : ""
  const head = `IEA — ${s} for ${c}${years}${fq ? `, flow "${flow}"` : ""}${pq ? `, product "${product}"` : ""} (showing ${shown.length} of ${filtered.length} rows)`
  return limitText(`${head}\n${lines.join("\n")}`)
}
