/**
 * ASX — Australian Securities Exchange listed companies directory.
 * Keyless: public CSV download, no signup, no API key, no environment variables.
 *
 * Source: https://www.asx.com.au/asx/research/ASXListedCompanies.csv
 * Columns: Company name, ASX code, GICS industry group. First line holds the "as at" time.
 */
const UA = "awesome-servers-mcp/1.0 (asx-mcp)"
const CSV_URL = "https://www.asx.com.au/asx/research/ASXListedCompanies.csv"
const MAX_TEXT = 18000

export class AsxError extends Error {}

export interface AsxCompany {
  code: string
  name: string
  industry: string
}

export interface AsxDirectory {
  asAt: string
  companies: AsxCompany[]
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQ = false
        }
      } else {
        cur += ch
      }
    } else if (ch === '"') {
      inQ = true
    } else if (ch === ",") {
      out.push(cur)
      cur = ""
    } else {
      cur += ch
    }
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

/** Parse the ASX directory CSV: optional "as at" title line, header row, then quoted company rows. */
export function parseDirectory(text: string): AsxDirectory {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/)
  let asAt = ""
  let header = -1
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    const m = t.match(/^ASX listed companies as at (.+)$/i)
    if (m) asAt = m[1].trim()
    if (/^"?company name"?\s*,\s*"?asx code"?/i.test(t)) {
      header = i
      break
    }
  }
  if (header < 0) throw new AsxError("ASX returned an unexpected directory format")
  const companies: AsxCompany[] = []
  for (let i = header + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue
    const cols = parseCsvLine(lines[i])
    const name = (cols[0] ?? "").trim()
    const code = (cols[1] ?? "").trim()
    if (!name || !code) continue
    companies.push({ code, name, industry: (cols[2] ?? "").trim() || "Unclassified" })
  }
  if (companies.length === 0) throw new AsxError("ASX directory returned no companies")
  return { asAt, companies }
}

async function fetchDirectory(): Promise<AsxDirectory> {
  let res: Response
  try {
    res = await fetch(CSV_URL, {
      headers: { "User-Agent": UA, Accept: "text/csv,*/*" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new AsxError(`ASX request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new AsxError(`ASX responded HTTP ${res.status}`)
  return parseDirectory(await res.text())
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkLimit(limit: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AsxError("limit must be an integer from 1 to 100")
  }
}

function checkOffset(offset: number): void {
  if (!Number.isInteger(offset) || offset < 0 || offset > 100000) {
    throw new AsxError("offset must be an integer from 0 to 100000")
  }
}

function row(c: AsxCompany): string {
  return `- ${c.code} — ${c.name} (${c.industry})`
}

export async function listCompanies(limit = 20, offset = 0, industry?: string): Promise<string> {
  checkLimit(limit)
  checkOffset(offset)
  const dir = await fetchDirectory()
  const ind = norm((industry ?? "").trim())
  const list = ind ? dir.companies.filter((c) => norm(c.industry).includes(ind)) : dir.companies
  if (list.length === 0) throw new AsxError(`No ASX companies in a GICS industry group matching "${industry}"`)
  const picked = list.slice(offset, offset + limit)
  if (picked.length === 0) {
    throw new AsxError(`offset ${offset} is past the end of the list (${list.length} companies)`)
  }
  const header =
    `ASX — listed companies (${list.length}${ind ? ` in industry groups matching "${industry}"` : ""}, ` +
    `showing ${offset + 1}–${offset + picked.length}${dir.asAt ? `; as at ${dir.asAt}` : ""})`
  return limitText(`${header}\n${picked.map(row).join("\n")}`)
}

export async function searchCompanies(query: string, limit = 20): Promise<string> {
  checkLimit(limit)
  const q = norm(query.trim())
  if (!q) throw new AsxError("query must not be empty")
  const dir = await fetchDirectory()
  const matches = dir.companies.filter((c) => norm(c.code).includes(q) || norm(c.name).includes(q))
  if (matches.length === 0) throw new AsxError(`No ASX company matches "${query}"`)
  const picked = matches.slice(0, limit)
  const header = `ASX — listed companies matching "${query}" (${matches.length} match${matches.length === 1 ? "" : "es"}, showing ${picked.length})`
  return limitText(`${header}\n${picked.map(row).join("\n")}`)
}

export async function getCompany(code: string): Promise<string> {
  const raw = code.trim()
  if (!/^[A-Za-z0-9]{1,6}$/.test(raw)) throw new AsxError("code must be 1 to 6 letters or digits (e.g. BHP)")
  const dir = await fetchDirectory()
  const c = dir.companies.find((x) => x.code.toUpperCase() === raw.toUpperCase())
  if (!c) throw new AsxError(`No ASX-listed company with code "${raw}"`)
  const lines = [
    `ASX — company ${c.code}`,
    `- name: ${c.name}`,
    `- ASX code: ${c.code}`,
    `- GICS industry group: ${c.industry}`,
  ]
  if (dir.asAt) lines.push(`- directory as at: ${dir.asAt}`)
  return limitText(lines.join("\n"))
}

export async function listIndustryGroups(): Promise<string> {
  const dir = await fetchDirectory()
  const counts = new Map<string, number>()
  for (const c of dir.companies) counts.set(c.industry, (counts.get(c.industry) ?? 0) + 1)
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const header =
    `ASX — GICS industry groups (${groups.length}, ${dir.companies.length} companies` +
    `${dir.asAt ? `; as at ${dir.asAt}` : ""})`
  const lines = groups.map(([name, n]) => `- ${name}: ${n} compan${n === 1 ? "y" : "ies"}`)
  return limitText(`${header}\n${lines.join("\n")}`)
}
