/**
 * UN Human Development Report (HDR 2023-24) composite indices time series.
 * Keyless: no signup, no API key, no environment variables.
 *
 * CSV: https://hdr.undp.org/sites/default/files/2023-24_HDR/HDR23-24_Composite_indices_complete_time_series.csv
 * Encoding: Windows-1252 (the file contains names like Côte d'Ivoire and Türkiye).
 */
const UA = "awesome-servers-mcp/1.0 (hdr-mcp)"
const CSV_URL =
  "https://hdr.undp.org/sites/default/files/2023-24_HDR/HDR23-24_Composite_indices_complete_time_series.csv"
const TTL_MS = 10 * 60 * 1000
const MAX_TEXT = 18000

export class HdrError extends Error {}

const LABELS: Record<string, string> = {
  abr: "Adolescent birth rate",
  coef_ineq: "Coefficient of human inequality",
  eys: "Expected years of schooling",
  eys_f: "Expected years of schooling, female",
  eys_m: "Expected years of schooling, male",
  gdi: "Gender Development Index (GDI)",
  gdi_group: "GDI group",
  gii: "Gender Inequality Index (GII)",
  gii_rank: "GII rank",
  gnipc: "GNI per capita (2017 PPP $)",
  hdi: "Human Development Index (HDI)",
  hdi_f: "HDI, female",
  hdi_m: "HDI, male",
  hdi_rank: "HDI rank",
  ihdi: "Inequality-adjusted HDI (IHDI)",
  ineq_edu: "Inequality in education",
  ineq_inc: "Inequality in income",
  ineq_le: "Inequality in life expectancy",
  le: "Life expectancy at birth",
  le_f: "Life expectancy at birth, female",
  le_m: "Life expectancy at birth, male",
  lfpr_f: "Labor force participation rate, female",
  lfpr_m: "Labor force participation rate, male",
  loss: "Loss due to inequality",
  mmr: "Maternal mortality ratio",
  mys: "Mean years of schooling",
  mys_f: "Mean years of schooling, female",
  mys_m: "Mean years of schooling, male",
  phdi: "Planetary pressures-adjusted HDI (PHDI)",
  pop_total: "Population, total",
  se_f: "Population with at least some secondary education, female",
  se_m: "Population with at least some secondary education, male",
}

const REGION_NAMES: Record<string, string> = {
  AS: "Arab States",
  EAP: "East Asia and the Pacific",
  ECA: "Europe and Central Asia",
  LAC: "Latin America and the Caribbean",
  SA: "South Asia",
  SSA: "Sub-Saharan Africa",
}

interface HdrRow {
  iso3: string
  country: string
  hdiCode: string
  region: string
  values: Record<string, Record<string, number>>
}

interface HdrData {
  prefixes: string[]
  yearsByPrefix: Record<string, string[]>
  rows: HdrRow[]
}

let cache: { at: number; data: HdrData } | null = null

export function resetCache(): void {
  cache = null
}

async function fetchCsv(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/csv,*/*" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new HdrError(`HDR request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new HdrError(`HDR responded HTTP ${res.status}`)
  const buf = await res.arrayBuffer()
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf)
  } catch {
    return new TextDecoder("windows-1252").decode(buf)
  }
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"'
          i++
        } else inQuotes = false
      } else cur += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ",") {
      out.push(cur)
      cur = ""
    } else cur += ch
  }
  out.push(cur)
  return out
}

export function parseHdrCsv(text: string): HdrData {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "")
  if (lines.length < 2) throw new HdrError("HDR CSV is empty")
  const header = parseCsvLine(lines[0]).map((h) => h.trim())
  const iIso3 = header.indexOf("iso3")
  const iCountry = header.indexOf("country")
  const iHdiCode = header.indexOf("hdicode")
  const iRegion = header.indexOf("region")
  if (iIso3 < 0 || iCountry < 0) throw new HdrError("HDR CSV has an unexpected header")
  const yearCols: { idx: number; prefix: string; year: string }[] = []
  const yearsByPrefix: Record<string, string[]> = {}
  header.forEach((h, idx) => {
    const m = h.match(/^(.+)_(\d{4})$/)
    if (!m) return
    yearCols.push({ idx, prefix: m[1], year: m[2] })
    const set = new Set<string>(yearsByPrefix[m[1]] ?? [])
    set.add(m[2])
    yearsByPrefix[m[1]] = [...set]
  })
  const prefixes = Object.keys(yearsByPrefix).sort()
  for (const p of prefixes) yearsByPrefix[p].sort()
  if (yearCols.length === 0) throw new HdrError("HDR CSV has no year columns")
  const rows: HdrRow[] = []
  for (const line of lines.slice(1)) {
    const cols = parseCsvLine(line)
    const iso3 = (cols[iIso3] ?? "").trim()
    const country = (cols[iCountry] ?? "").trim()
    if (!iso3 || !country) continue
    const values: Record<string, Record<string, number>> = {}
    for (const yc of yearCols) {
      const raw = (cols[yc.idx] ?? "").trim()
      if (raw === "") continue
      const n = Number(raw)
      if (!Number.isFinite(n)) continue
      const bucket = values[yc.prefix] ?? {}
      bucket[yc.year] = n
      values[yc.prefix] = bucket
    }
    rows.push({
      iso3,
      country,
      hdiCode: iHdiCode >= 0 ? (cols[iHdiCode] ?? "").trim() : "",
      region: iRegion >= 0 ? (cols[iRegion] ?? "").trim() : "",
      values,
    })
  }
  if (rows.length === 0) throw new HdrError("HDR CSV has no data rows")
  return { prefixes, yearsByPrefix, rows }
}

async function loadData(): Promise<HdrData> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data
  const data = parseHdrCsv(await fetchCsv(CSV_URL))
  cache = { at: Date.now(), data }
  return data
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function labelOf(prefix: string): string {
  return LABELS[prefix] ?? prefix
}

function fmt(v: number, digits: number): string {
  return String(Number(v.toFixed(digits)))
}

function findCountry(rows: HdrRow[], query: string): HdrRow {
  const q = query.trim().toLowerCase()
  if (!q) throw new HdrError("country must not be empty")
  const exact = rows.find((r) => r.iso3.toLowerCase() === q || r.country.toLowerCase() === q)
  if (exact) return exact
  const hits = rows.filter((r) => r.country.toLowerCase().includes(q))
  if (hits.length === 0) throw new HdrError(`No HDR country matches "${query}"`)
  if (hits.length > 1) {
    throw new HdrError(`Multiple HDR countries match "${query}": ${hits.slice(0, 8).map((h) => h.country).join(", ")}${hits.length > 8 ? ", …" : ""}. Be more specific.`)
  }
  return hits[0]
}

function checkPrefix(data: HdrData, indicator: string): string {
  const key = indicator.trim().toLowerCase()
  const prefix = data.prefixes.find((p) => p.toLowerCase() === key)
  if (!prefix) throw new HdrError(`Unknown HDR indicator "${indicator}". Use list_indicators to see prefixes.`)
  return prefix
}

export async function listIndicators(): Promise<string> {
  const data = await loadData()
  const lines = data.prefixes.map((p) => {
    const ys = data.yearsByPrefix[p]
    return `- ${p}: ${labelOf(p)} (${ys[0]}–${ys[ys.length - 1]})`
  })
  return limitText(`UN Human Development Report — indicators (${data.prefixes.length})\n${lines.join("\n")}`)
}

export async function countryProfile(country: string, year = 2022): Promise<string> {
  if (!Number.isInteger(year)) throw new HdrError("year must be an integer such as 2022")
  const data = await loadData()
  const y = String(year)
  if (!data.yearsByPrefix.hdi.includes(y)) {
    const ys = data.yearsByPrefix.hdi
    throw new HdrError(`No HDR data for year ${year} (available ${ys[0]}–${ys[ys.length - 1]})`)
  }
  const row = findCountry(data.rows, country)
  const get = (p: string): number | undefined => row.values[p]?.[y]
  const lines = [`UN Human Development Report — ${row.country} (${row.iso3})`]
  if (row.hdiCode) lines.push(`HDI group: ${row.hdiCode}`)
  if (row.region) lines.push(`Region: ${REGION_NAMES[row.region] ?? row.region} (${row.region})`)
  const rank = row.values.hdi_rank?.[y]
  if (rank !== undefined) lines.push(`HDI rank (${y}): ${rank}`)
  const hdi = get("hdi")
  if (hdi !== undefined) lines.push(`HDI: ${fmt(hdi, 3)}`)
  const le = get("le")
  if (le !== undefined) lines.push(`Life expectancy at birth: ${fmt(le, 1)} years`)
  const eys = get("eys")
  if (eys !== undefined) lines.push(`Expected years of schooling: ${fmt(eys, 2)} years`)
  const mys = get("mys")
  if (mys !== undefined) lines.push(`Mean years of schooling: ${fmt(mys, 2)} years`)
  const gnipc = get("gnipc")
  if (gnipc !== undefined) lines.push(`GNI per capita (2017 PPP $): ${fmt(gnipc, 1)}`)
  if (lines.length === 1) throw new HdrError(`No HDR data for ${row.country} in ${year}`)
  return limitText(lines.join("\n"))
}

export async function indicatorTrend(country: string, indicator = "hdi"): Promise<string> {
  const data = await loadData()
  const prefix = checkPrefix(data, indicator)
  const row = findCountry(data.rows, country)
  const entries = Object.entries(row.values[prefix] ?? {}).sort((a, b) => Number(a[0]) - Number(b[0]))
  if (entries.length === 0) throw new HdrError(`No HDR data for ${row.country} on ${prefix}`)
  const lines = entries.map(([yr, v]) => `- ${yr}: ${fmt(v, 3)}`)
  return limitText(`UN Human Development Report — ${row.country} (${row.iso3}): ${labelOf(prefix)}\n${lines.join("\n")}`)
}

export async function ranking(year: number, indicator = "hdi", limit = 10): Promise<string> {
  if (!Number.isInteger(year)) throw new HdrError("year must be an integer such as 2022")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new HdrError("limit must be an integer from 1 to 50")
  const data = await loadData()
  const prefix = checkPrefix(data, indicator)
  const y = String(year)
  const ys = data.yearsByPrefix[prefix]
  if (!ys.includes(y)) throw new HdrError(`No HDR data for ${prefix} in ${year} (available ${ys[0]}–${ys[ys.length - 1]})`)
  const all = data.rows
    .filter((r) => r.values[prefix]?.[y] !== undefined)
    .map((r) => ({ iso3: r.iso3, country: r.country, value: r.values[prefix][y] as number }))
  if (all.length === 0) throw new HdrError(`No HDR data for ${prefix} in ${year}`)
  const ascending = /_rank$/.test(prefix)
  all.sort((a, b) => (ascending ? a.value - b.value : b.value - a.value) || a.country.localeCompare(b.country))
  const top = all.slice(0, limit)
  const lines = top.map((r, i) => `- ${i + 1}. ${r.country} (${r.iso3}): ${fmt(r.value, 3)}`)
  const order = ascending ? "lowest" : "top"
  return limitText(`UN Human Development Report — ${order} ${top.length} countries on ${labelOf(prefix)} in ${year} (of ${all.length})\n${lines.join("\n")}`)
}
