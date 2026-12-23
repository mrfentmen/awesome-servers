/**
 * World Justice Project Rule of Law Index via World Bank Data360.
 * Keyless: no signup, no API key, no environment variables.
 *
 * CSV: https://data360files.worldbank.org/data360-data/data/WJP_ROL/WJP_ROL_WIDEF.csv
 * Wide SDMX format: REF_AREA, INDICATOR, REF_AREA_LABEL, INDICATOR_LABEL, year columns.
 */
const UA = "awesome-servers-mcp/1.0 (wjp-mcp)"
const CSV_URL = "https://data360files.worldbank.org/data360-data/data/WJP_ROL/WJP_ROL_WIDEF.csv"
const TTL_MS = 10 * 60 * 1000
const MAX_TEXT = 18000
const LABEL_PREFIX = "WJP Rule of Law Index:"

interface WjpRow {
  area: string
  areaLabel: string
  indicator: string
  indicatorLabel: string
  values: Record<string, number>
}

export class WjpError extends Error {}

let cache: { at: number; rows: WjpRow[] } | null = null

export function resetCache(): void {
  cache = null
}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/csv,*/*" },
      signal: AbortSignal.timeout(45000),
    })
  } catch (e) {
    throw new WjpError(`World Bank Data360 request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new WjpError(`World Bank Data360 responded HTTP ${res.status}`)
  return res.text()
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

export function parseWjpCsv(text: string): WjpRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "")
  if (lines.length < 2) throw new WjpError("WJP CSV is empty")
  const header = parseCsvLine(lines[0]).map((h) => h.trim())
  const iArea = header.indexOf("REF_AREA")
  const iIndicator = header.indexOf("INDICATOR")
  const iAreaLabel = header.indexOf("REF_AREA_LABEL")
  const iIndicatorLabel = header.indexOf("INDICATOR_LABEL")
  if (iArea < 0 || iIndicator < 0) throw new WjpError("WJP CSV has an unexpected header")
  const yearCols: { idx: number; year: string }[] = []
  header.forEach((h, idx) => {
    if (/^\d{4}$/.test(h)) yearCols.push({ idx, year: h })
  })
  if (yearCols.length === 0) throw new WjpError("WJP CSV has no year columns")
  const rows: WjpRow[] = []
  for (const line of lines.slice(1)) {
    const cols = parseCsvLine(line)
    const area = (cols[iArea] ?? "").trim()
    const indicator = (cols[iIndicator] ?? "").trim()
    if (!area || !indicator) continue
    const values: Record<string, number> = {}
    for (const yc of yearCols) {
      const raw = (cols[yc.idx] ?? "").trim()
      if (raw === "") continue
      const n = Number(raw)
      if (Number.isFinite(n)) values[yc.year] = n
    }
    rows.push({
      area,
      areaLabel: iAreaLabel >= 0 ? (cols[iAreaLabel] ?? "").trim() : area,
      indicator,
      indicatorLabel: iIndicatorLabel >= 0 ? (cols[iIndicatorLabel] ?? "").trim() : indicator,
      values,
    })
  }
  if (rows.length === 0) throw new WjpError("WJP CSV has no data rows")
  return rows
}

async function loadRows(): Promise<WjpRow[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows
  const rows = parseWjpCsv(await fetchText(CSV_URL))
  cache = { at: Date.now(), rows }
  return rows
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function shortLabel(label: string): string {
  return label.startsWith(LABEL_PREFIX) ? label.slice(LABEL_PREFIX.length).trim() : label
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000
}

function indicatorsOf(rows: WjpRow[]): { code: string; label: string }[] {
  const map = new Map<string, string>()
  for (const r of rows) if (!map.has(r.indicator)) map.set(r.indicator, r.indicatorLabel)
  return [...map.entries()].map(([code, label]) => ({ code, label })).sort((a, b) => a.code.localeCompare(b.code))
}

function findArea(rows: WjpRow[], query: string): { area: string; label: string } {
  const q = query.trim().toLowerCase()
  if (!q) throw new WjpError("country must not be empty")
  const map = new Map<string, string>()
  for (const r of rows) if (!map.has(r.area)) map.set(r.area, r.areaLabel)
  const all = [...map.entries()].map(([area, label]) => ({ area, label }))
  const exact = all.find((a) => a.area.toLowerCase() === q || a.label.toLowerCase() === q)
  if (exact) return exact
  const hits = all.filter((a) => a.label.toLowerCase().includes(q))
  if (hits.length === 0) throw new WjpError(`No WJP country matches "${query}"`)
  if (hits.length > 1) {
    throw new WjpError(`Multiple WJP countries match "${query}": ${hits.slice(0, 8).map((h) => h.label).join(", ")}${hits.length > 8 ? ", …" : ""}. Be more specific.`)
  }
  return hits[0]
}

function findIndicator(rows: WjpRow[], query: string): { code: string; label: string } {
  const q = query.trim().toLowerCase()
  const all = indicatorsOf(rows)
  const exact = all.find((i) => i.code.toLowerCase() === q)
  if (exact) return exact
  const hits = all.filter((i) => i.label.toLowerCase().includes(q))
  if (hits.length === 1) return hits[0]
  if (hits.length === 0) throw new WjpError(`Unknown WJP indicator "${query}". Use list_indicators to see codes.`)
  throw new WjpError(`Indicator "${query}" is ambiguous: ${hits.slice(0, 8).map((h) => h.code).join(", ")}`)
}

export async function listIndicators(): Promise<string> {
  const rows = await loadRows()
  const all = indicatorsOf(rows)
  const lines = all.map((i) => `- ${i.code}: ${shortLabel(i.label)}`)
  return limitText(`WJP Rule of Law Index — indicators (${all.length})\n${lines.join("\n")}`)
}

export async function countryScores(country: string, year?: number): Promise<string> {
  const rows = await loadRows()
  const c = findArea(rows, country)
  const mine = rows.filter((r) => r.area === c.area)
  const years = new Set<number>()
  for (const r of mine) for (const y of Object.keys(r.values)) years.add(Number(y))
  const sortedYears = [...years].sort((a, b) => a - b)
  const pickYear = year ?? sortedYears[sortedYears.length - 1]
  const lines: string[] = []
  const ordered = mine.slice().sort((a, b) => {
    const ao = a.indicator.endsWith("OVRL") ? "" : a.indicator
    const bo = b.indicator.endsWith("OVRL") ? "" : b.indicator
    return ao.localeCompare(bo)
  })
  for (const r of ordered) {
    const v = r.values[String(pickYear)]
    if (v === undefined) continue
    lines.push(`- ${shortLabel(r.indicatorLabel)}: ${round3(v)}`)
  }
  if (lines.length === 0) {
    throw new WjpError(`No WJP scores for ${c.label} in ${pickYear} (available years: ${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}; some years are missing)`)
  }
  return limitText(`WJP Rule of Law Index — ${c.label} (${c.area}), ${pickYear}\n${lines.join("\n")}`)
}

export async function countryTrend(country: string, indicator = "WJP_ROL_OVRL"): Promise<string> {
  const rows = await loadRows()
  const c = findArea(rows, country)
  const ind = findIndicator(rows, indicator)
  const row = rows.find((r) => r.area === c.area && r.indicator === ind.code)
  const entries = row ? Object.entries(row.values).sort((a, b) => Number(a[0]) - Number(b[0])) : []
  if (entries.length === 0) throw new WjpError(`No WJP data for ${c.label} on ${ind.code}`)
  const lines = entries.map(([y, v]) => `- ${y}: ${round3(v)}`)
  return limitText(`WJP Rule of Law Index — ${c.label} (${c.area}): ${shortLabel(ind.label)}\n${lines.join("\n")}`)
}

export async function ranking(year: number, indicator = "WJP_ROL_OVRL", limit = 10): Promise<string> {
  if (!Number.isInteger(year)) throw new WjpError("year must be an integer such as 2025")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new WjpError("limit must be an integer from 1 to 50")
  const rows = await loadRows()
  const ind = findIndicator(rows, indicator)
  const atYear = rows
    .filter((r) => r.indicator === ind.code && r.values[String(year)] !== undefined)
    .map((r) => ({ area: r.area, label: r.areaLabel, value: r.values[String(year)] as number }))
  if (atYear.length === 0) {
    const years = new Set<string>()
    for (const r of rows) for (const y of Object.keys(r.values)) years.add(y)
    const sorted = [...years].sort()
    throw new WjpError(`No WJP data for ${ind.code} in ${year} (available years: ${sorted.join(", ")})`)
  }
  atYear.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
  const top = atYear.slice(0, limit)
  const lines = top.map((r, i) => `- ${i + 1}. ${r.label} (${r.area}): ${round3(r.value)}`)
  return limitText(`WJP Rule of Law Index — top ${top.length} countries on ${shortLabel(ind.label)} in ${year} (of ${atYear.length})\n${lines.join("\n")}`)
}
