/**
 * Corruption Perceptions Index (Transparency International) via Our World in Data.
 * Keyless: no signup, no API key, no environment variables.
 *
 * CSV: https://ourworldindata.org/grapher/corruption-perceptions-index.csv
 * Columns: Entity, Code, Year, Corruption Perceptions Index, World region according to OWID
 */
const UA = "awesome-servers-mcp/1.0 (cpi-mcp)"
const CSV_URL = "https://ourworldindata.org/grapher/corruption-perceptions-index.csv"
const TTL_MS = 10 * 60 * 1000
const MAX_TEXT = 18000

export class CpiError extends Error {}

interface CpiRow {
  entity: string
  code: string
  year: number
  score: number
  region: string
}

let cache: { at: number; rows: CpiRow[] } | null = null

export function resetCache(): void {
  cache = null
}

async function fetchText(url: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/csv,*/*" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new CpiError(`Our World in Data request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new CpiError(`Our World in Data responded HTTP ${res.status}`)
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

export function parseCpiCsv(text: string): CpiRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "")
  if (lines.length < 2) throw new CpiError("CPI CSV is empty")
  const header = parseCsvLine(lines[0]).map((h) => h.trim())
  const iEntity = header.indexOf("Entity")
  const iCode = header.indexOf("Code")
  const iYear = header.indexOf("Year")
  const iScore = header.indexOf("Corruption Perceptions Index")
  const iRegion = header.indexOf("World region according to OWID")
  if (iEntity < 0 || iYear < 0 || iScore < 0) throw new CpiError("CPI CSV has an unexpected header")
  const rows: CpiRow[] = []
  for (const line of lines.slice(1)) {
    const cols = parseCsvLine(line)
    const entity = (cols[iEntity] ?? "").trim()
    const year = Number((cols[iYear] ?? "").trim())
    const score = Number((cols[iScore] ?? "").trim())
    if (!entity || !Number.isInteger(year) || !Number.isFinite(score)) continue
    rows.push({
      entity,
      code: iCode >= 0 ? (cols[iCode] ?? "").trim() : "",
      year,
      score,
      region: iRegion >= 0 ? (cols[iRegion] ?? "").trim() : "",
    })
  }
  if (rows.length === 0) throw new CpiError("CPI CSV has no data rows")
  return rows
}

async function loadRows(): Promise<CpiRow[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows
  const rows = parseCpiCsv(await fetchText(CSV_URL))
  cache = { at: Date.now(), rows }
  return rows
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function findEntity(rows: CpiRow[], query: string): { entity: string; code: string; region: string } {
  const q = query.trim().toLowerCase()
  if (!q) throw new CpiError("country must not be empty")
  const byEntity = new Map<string, { entity: string; code: string; region: string }>()
  for (const r of rows) {
    if (!byEntity.has(r.entity)) byEntity.set(r.entity, { entity: r.entity, code: r.code, region: r.region })
  }
  const all = [...byEntity.values()]
  const exact = all.find((c) => c.entity.toLowerCase() === q || (c.code && c.code.toLowerCase() === q))
  if (exact) return exact
  const hits = all.filter((c) => c.entity.toLowerCase().includes(q) || (c.code && c.code.toLowerCase() === q))
  if (hits.length === 0) throw new CpiError(`No CPI country matches "${query}"`)
  if (hits.length > 1) {
    const names = hits.slice(0, 8).map((h) => h.entity).join(", ")
    throw new CpiError(`Multiple CPI countries match "${query}": ${names}${hits.length > 8 ? ", …" : ""}. Be more specific.`)
  }
  return hits[0]
}

function yearRange(rows: CpiRow[]): { min: number; max: number } {
  let min = Infinity
  let max = -Infinity
  for (const r of rows) {
    if (r.year < min) min = r.year
    if (r.year > max) max = r.year
  }
  return { min, max }
}

export async function countryScores(country: string, year?: number): Promise<string> {
  const rows = await loadRows()
  const c = findEntity(rows, country)
  const mine = rows.filter((r) => r.entity === c.entity).sort((a, b) => a.year - b.year)
  const range = yearRange(rows)
  let pick: CpiRow | undefined
  if (year !== undefined) {
    if (!Number.isInteger(year)) throw new CpiError("year must be an integer such as 2024")
    pick = mine.find((r) => r.year === year)
    if (!pick) throw new CpiError(`No CPI score for ${c.entity} in ${year} (available ${mine[0].year}–${mine[mine.length - 1].year})`)
  } else {
    pick = mine[mine.length - 1]
  }
  void range
  const lines = [`CPI (Transparency International) — ${c.entity}${c.code ? ` (${c.code})` : ""}`]
  if (c.region) lines.push(`Region: ${c.region}`)
  lines.push(`Score: ${pick.score} / 100 (${pick.year})`)
  return lines.join("\n")
}

export async function countryTrend(country: string): Promise<string> {
  const rows = await loadRows()
  const c = findEntity(rows, country)
  const mine = rows.filter((r) => r.entity === c.entity).sort((a, b) => a.year - b.year)
  if (mine.length === 0) throw new CpiError(`No CPI data for ${c.entity}`)
  const lines = mine.map((r) => `- ${r.year}: ${r.score}`)
  return limitText(`CPI (Transparency International) — ${c.entity}${c.code ? ` (${c.code})` : ""} trend (${mine[0].year}–${mine[mine.length - 1].year})\n${lines.join("\n")}`)
}

export async function ranking(year: number, limit = 10): Promise<string> {
  if (!Number.isInteger(year)) throw new CpiError("year must be an integer such as 2024")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new CpiError("limit must be an integer from 1 to 50")
  const rows = await loadRows()
  const range = yearRange(rows)
  const atYear = rows.filter((r) => r.year === year)
  if (atYear.length === 0) throw new CpiError(`No CPI data for year ${year} (available ${range.min}–${range.max})`)
  const sorted = atYear.sort((a, b) => b.score - a.score || a.entity.localeCompare(b.entity))
  const top = sorted.slice(0, limit)
  const lines = top.map((r, i) => `- ${i + 1}. ${r.entity}${r.code ? ` (${r.code})` : ""}: ${r.score}`)
  return limitText(`CPI (Transparency International) — top ${top.length} countries in ${year} (of ${sorted.length})\n${lines.join("\n")}`)
}
