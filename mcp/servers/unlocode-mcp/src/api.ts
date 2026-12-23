/**
 * UN/LOCODE — United Nations Code for Trade and Transport Locations.
 * Keyless: no signup, no API key, no environment variables.
 *
 * CSV mirror: https://raw.githubusercontent.com/datasets/un-locode/main/data/code-list.csv
 * Columns: Change, Country, Location, Name, NameWoDiacritics, Subdivision, Status,
 *          Function, Date, IATA, Coordinates, Remarks
 */
const UA = "awesome-servers-mcp/1.0 (unlocode-mcp)"
const CSV_URL = "https://raw.githubusercontent.com/datasets/un-locode/main/data/code-list.csv"
const TTL_MS = 10 * 60 * 1000
const MAX_TEXT = 18000

export class UnlocodeError extends Error {}

export interface Place {
  code: string
  country: string
  location: string
  name: string
  nameAscii: string
  subdivision: string
  status: string
  functionCode: string
  date: string
  iata: string
  coordinates: string
  remarks: string
}

let cache: { at: number; rows: Place[] } | null = null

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
    throw new UnlocodeError(`UN/LOCODE request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new UnlocodeError(`UN/LOCODE source responded HTTP ${res.status}`)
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

export function parseUnlocodeCsv(text: string): Place[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "")
  if (lines.length < 2) throw new UnlocodeError("UN/LOCODE CSV is empty")
  const header = parseCsvLine(lines[0]).map((h) => h.trim())
  const col = (name: string): number => header.indexOf(name)
  const iCountry = col("Country")
  const iLocation = col("Location")
  const iName = col("Name")
  if (iCountry < 0 || iLocation < 0 || iName < 0) throw new UnlocodeError("UN/LOCODE CSV has an unexpected header")
  const idx = {
    ascii: col("NameWoDiacritics"),
    subdivision: col("Subdivision"),
    status: col("Status"),
    fn: col("Function"),
    date: col("Date"),
    iata: col("IATA"),
    coordinates: col("Coordinates"),
    remarks: col("Remarks"),
  }
  const pick = (cols: string[], i: number): string => (i >= 0 ? (cols[i] ?? "").trim() : "")
  const rows: Place[] = []
  for (const line of lines.slice(1)) {
    const c = parseCsvLine(line)
    const country = pick(c, iCountry).toUpperCase()
    const location = pick(c, iLocation).toUpperCase()
    const name = pick(c, iName)
    if (country.length !== 2 || location.length !== 3 || !name) continue
    rows.push({
      code: `${country}${location}`,
      country,
      location,
      name,
      nameAscii: pick(c, idx.ascii),
      subdivision: pick(c, idx.subdivision),
      status: pick(c, idx.status),
      functionCode: pick(c, idx.fn),
      date: pick(c, idx.date),
      iata: pick(c, idx.iata),
      coordinates: pick(c, idx.coordinates),
      remarks: pick(c, idx.remarks),
    })
  }
  if (rows.length === 0) throw new UnlocodeError("UN/LOCODE CSV has no data rows")
  return rows
}

async function loadRows(): Promise<Place[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows
  const rows = parseUnlocodeCsv(await fetchText(CSV_URL))
  cache = { at: Date.now(), rows }
  return rows
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function normalizeCode(input: string): string {
  const code = input.trim().replace(/[\s/-]/g, "").toUpperCase()
  if (!/^[A-Z]{2}[A-Z0-9]{3}$/.test(code)) {
    throw new UnlocodeError("code must be a 5-character UN/LOCODE such as USNYC or DEHAM (country + 3-character location)")
  }
  return code
}

export async function lookupCode(input: string): Promise<string> {
  const code = normalizeCode(input)
  const rows = await loadRows()
  const matches = rows.filter((r) => r.code === code)
  if (matches.length === 0) throw new UnlocodeError(`No UN/LOCODE entry for "${code}"`)
  const p = matches[0]
  const lines = [
    `UN/LOCODE — ${p.code}: ${p.name}${p.nameAscii && p.nameAscii !== p.name ? ` (ASCII: ${p.nameAscii})` : ""}`,
    `Country: ${p.country}`,
    `Location: ${p.location}`,
    p.subdivision ? `Subdivision: ${p.subdivision}` : "",
    p.status ? `Status: ${p.status}` : "",
    p.functionCode ? `Function code: ${p.functionCode}` : "",
    p.date ? `Date: ${p.date}` : "",
    p.iata ? `IATA: ${p.iata}` : "",
    p.coordinates ? `Coordinates: ${p.coordinates}` : "",
    p.remarks ? `Remarks: ${p.remarks}` : "",
  ].filter(Boolean)
  if (matches.length > 1) lines.push(`Note: ${matches.length - 1} more entries share this code`)
  return limitText(lines.join("\n"))
}

export async function searchPlaces(query?: string, country?: string, limit = 20): Promise<string> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new UnlocodeError("limit must be an integer from 1 to 100")
  const q = (query ?? "").trim().toLowerCase()
  const cc = (country ?? "").trim().toUpperCase()
  if (q && q.length < 2) throw new UnlocodeError("query must be at least 2 characters")
  if (cc && !/^[A-Z]{2}$/.test(cc)) throw new UnlocodeError("country must be a two-letter ISO country code such as US")
  if (!q && !cc) throw new UnlocodeError("Provide a query (at least 2 characters) or a country code")
  const rows = await loadRows()
  const hits = rows.filter(
    (r) =>
      (!cc || r.country === cc) &&
      (!q || r.name.toLowerCase().includes(q) || r.nameAscii.toLowerCase().includes(q) || r.code.toLowerCase() === q)
  )
  if (hits.length === 0) {
    throw new UnlocodeError(`No UN/LOCODE place matches${cc ? ` in ${cc}` : ""}${q ? ` "${query}"` : ""}`)
  }
  hits.sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name) || a.code.localeCompare(b.code))
  const shown = hits.slice(0, limit)
  const lines = shown.map((p) => {
    const where = [p.subdivision, p.country].filter(Boolean).join(", ")
    return `- ${p.code}: ${p.name} — ${where}${p.coordinates ? ` — ${p.coordinates}` : ""}`
  })
  const head = `UN/LOCODE — places${cc ? ` in ${cc}` : ""}${q ? ` matching "${query}"` : ""} (showing ${shown.length} of ${hits.length})`
  return limitText(`${head}\n${lines.join("\n")}`)
}
