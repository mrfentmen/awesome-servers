/**
 * IAEA Power Reactor Information System (PRIS) — public JSON endpoints.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - Countries: https://pris-stats.iaea.org/country/countries/
 *  - Reactors by country code: https://pris-stats.iaea.org/reactor/reactors-by-code/{code}/
 */
const UA = "awesome-servers-mcp/1.0 (iaea-pris-mcp)"
const BASE = "https://pris-stats.iaea.org"
const MAX_TEXT = 18000

export class IaeaPrisError extends Error {}

async function getJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new IaeaPrisError(`IAEA PRIS request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new IaeaPrisError(`IAEA PRIS responded HTTP ${res.status}`)
  const body = await res.text()
  try {
    return JSON.parse(body)
  } catch {
    throw new IaeaPrisError("IAEA PRIS returned invalid JSON")
  }
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}

function day(v: unknown): string {
  const s = str(v)
  return s ? s.slice(0, 10) : ""
}

function items(data: unknown): Record<string, unknown>[] {
  if (!data || typeof data !== "object" || !Array.isArray((data as { items?: unknown }).items)) {
    throw new IaeaPrisError("IAEA PRIS returned an unexpected response")
  }
  return ((data as { items: unknown[] }).items).filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkCode(country: string): string {
  const c = country.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(c)) throw new IaeaPrisError("country must be a two-letter PRIS country code such as US or FR (use list_countries)")
  return c
}

export interface Country {
  code: string
  name: string
  longName: string
  region: string
}

export function parseCountries(data: unknown): Country[] {
  const out: Country[] = []
  for (const o of items(data)) {
    const code = str(o.countryCode)
    if (!code) continue
    out.push({ code, name: str(o.name), longName: str(o.longName), region: str(o.region) })
  }
  if (out.length === 0) throw new IaeaPrisError("IAEA PRIS returned no countries")
  return out
}

export interface Reactor {
  id: number | null
  countryCode: string
  countryName: string
  unitName: string
  alternateName: string
  typeCode: string
  typeName: string
  statusName: string
  model: string
  siteName: string
  operatorName: string
  ownerName: string
  regionName: string
  thermalPower: number | null
  grossElectricalCapacity: number | null
  netElectricalCapacity: number | null
  designNetElectricalCapacity: number | null
  constructionDate: string
  criticalityDate: string
  gridDate: string
  commercialDate: string
  shutdownDate: string
  informationStatusDescription: string
}

export function parseReactors(data: unknown): Reactor[] {
  const out: Reactor[] = []
  for (const o of items(data)) {
    const unitName = str(o.unitName)
    if (!unitName) continue
    out.push({
      id: num(o.id),
      countryCode: str(o.countryCode),
      countryName: str(o.countryName),
      unitName,
      alternateName: str(o.alternateName),
      typeCode: str(o.typeCode),
      typeName: str(o.typeName),
      statusName: str(o.statusName),
      model: str(o.model),
      siteName: str(o.siteName),
      operatorName: str(o.operatorName),
      ownerName: str(o.ownerName),
      regionName: str(o.regionName),
      thermalPower: num(o.thermalPower),
      grossElectricalCapacity: num(o.grossElectricalCapacity),
      netElectricalCapacity: num(o.netElectricalCapacity),
      designNetElectricalCapacity: num(o.designNetElectricalCapacity),
      constructionDate: day(o.constructionDate),
      criticalityDate: day(o.criticalityDate),
      gridDate: day(o.gridDate),
      commercialDate: day(o.commercialDate),
      shutdownDate: day(o.shutdownDate),
      informationStatusDescription: str(o.informationStatusDescription),
    })
  }
  if (out.length === 0) throw new IaeaPrisError("IAEA PRIS returned no reactors for this country")
  return out
}

export async function listCountries(): Promise<string> {
  const countries = parseCountries(await getJson(`${BASE}/country/countries/`))
  countries.sort((a, b) => a.name.localeCompare(b.name))
  const lines = countries.map((c) => `- ${c.code}: ${c.name}${c.longName && c.longName !== c.name ? ` (${c.longName})` : ""}${c.region ? ` — ${c.region}` : ""}`)
  return limitText(`IAEA PRIS — countries with power reactors (${countries.length})\n${lines.join("\n")}`)
}

export async function listReactors(country: string, status?: string, limit = 50): Promise<string> {
  const code = checkCode(country)
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new IaeaPrisError("limit must be an integer from 1 to 200")
  const all = parseReactors(await getJson(`${BASE}/reactor/reactors-by-code/${code}/`))
  const q = (status ?? "").trim().toLowerCase()
  const list = q ? all.filter((r) => r.statusName.toLowerCase().includes(q)) : all
  if (list.length === 0) throw new IaeaPrisError(`No IAEA PRIS reactor in ${code} matches status "${status}"`)
  const shown = list.slice(0, limit)
  const lines = shown.map((r) => {
    const type = r.typeCode || r.typeName || "type n/a"
    const bits = [
      `${r.unitName} (id ${r.id ?? "?"})`,
      r.statusName || "status n/a",
      type,
      `net ${r.netElectricalCapacity ?? "?"} MW`,
      `gross ${r.grossElectricalCapacity ?? "?"} MW`,
      r.commercialDate ? `commercial ${r.commercialDate}` : "",
      r.shutdownDate ? `shutdown ${r.shutdownDate}` : "",
      r.siteName ? `site ${r.siteName}` : "",
    ].filter(Boolean)
    return `- ${bits.join(" — ")}`
  })
  const label = (all[0]?.countryName || code).trim()
  const head = `IAEA PRIS — reactors in ${label} (${code})${q ? ` with status matching "${status}"` : ""}: showing ${shown.length} of ${list.length}`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function reactorDetails(country: string, reactorId: number): Promise<string> {
  const code = checkCode(country)
  if (!Number.isInteger(reactorId) || reactorId < 1) throw new IaeaPrisError("reactor_id must be a positive integer")
  const all = parseReactors(await getJson(`${BASE}/reactor/reactors-by-code/${code}/`))
  const r = all.find((x) => x.id === reactorId)
  if (!r) throw new IaeaPrisError(`No IAEA PRIS reactor with id ${reactorId} in country ${code}`)
  const lines = [
    `IAEA PRIS — ${r.unitName}${r.alternateName ? ` (${r.alternateName})` : ""}`,
    `Country: ${r.countryName || code} (${r.countryCode || code})`,
    `Status: ${r.statusName || "n/a"}`,
    `Type: ${r.typeCode ? `${r.typeCode} — ` : ""}${r.typeName || "n/a"}`,
    r.model ? `Model: ${r.model}` : "",
    r.siteName ? `Site: ${r.siteName}` : "",
    r.operatorName ? `Operator: ${r.operatorName}` : "",
    r.ownerName ? `Owner: ${r.ownerName}` : "",
    r.regionName ? `Region: ${r.regionName}` : "",
    `Thermal power: ${r.thermalPower ?? "?"} MWt`,
    `Gross electrical capacity: ${r.grossElectricalCapacity ?? "?"} MWe`,
    `Net electrical capacity: ${r.netElectricalCapacity ?? "?"} MWe`,
    `Design net electrical capacity: ${r.designNetElectricalCapacity ?? "?"} MWe`,
    r.constructionDate ? `Construction start: ${r.constructionDate}` : "",
    r.criticalityDate ? `First criticality: ${r.criticalityDate}` : "",
    r.gridDate ? `Grid connection: ${r.gridDate}` : "",
    r.commercialDate ? `Commercial operation: ${r.commercialDate}` : "",
    r.shutdownDate ? `Permanent shutdown: ${r.shutdownDate}` : "",
    r.informationStatusDescription ? `Information status: ${r.informationStatusDescription}` : "",
  ].filter(Boolean)
  return limitText(lines.join("\n"))
}
