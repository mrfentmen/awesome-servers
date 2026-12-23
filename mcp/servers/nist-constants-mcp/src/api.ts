/**
 * NIST CODATA fundamental physical constants — keyless plain text table.
 * Source: https://physics.nist.gov/cuu/Constants/Table/allascii.txt
 *
 * The table is fixed-width. Every data row splits cleanly on 2+ spaces into:
 * Quantity | Value | Uncertainty | Unit (optional; dimensionless constants have 3 fields).
 * Digit groups inside values use single spaces ("7294.299 541 71") and are kept verbatim.
 */
const SOURCE_URL = "https://physics.nist.gov/cuu/Constants/Table/allascii.txt"
const UA = "awesome-servers-mcp/1.0 (nist-constants-mcp)"
const MAX_TEXT = 18000

export class NistError extends Error {}

export interface Constant {
  quantity: string
  value: string
  uncertainty: string
  unit: string
}

interface Dataset {
  edition: string
  constants: Constant[]
}

let datasetCache: Dataset | null = null

export function resetCache(): void {
  datasetCache = null
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

export function parseConstants(text: string): Constant[] {
  const out: Constant[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith("-") || line.startsWith("---")) continue
    if (/Quantity\s+Value\s+Uncertainty\s+Unit/.test(line)) continue
    if (/Fundamental Physical Constants|CODATA adjustment|^From:/.test(line)) continue
    const parts = line.split(/\s{2,}/)
    if (parts.length !== 3 && parts.length !== 4) continue
    const [quantity, value, uncertainty, unit] = parts
    if (!/\d/.test(value)) continue
    out.push({ quantity, value, uncertainty, unit: unit ?? "" })
  }
  return out
}

function editionOf(text: string): string {
  const m = /(\d{4})\s+CODATA adjustment/.exec(text)
  return m ? m[1] : "latest"
}

async function loadDataset(): Promise<Dataset> {
  if (datasetCache) return datasetCache
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(SOURCE_URL, { signal: ctrl.signal, headers: { accept: "text/plain,*/*", "user-agent": UA } })
    if (!res.ok) throw new NistError(`NIST responded HTTP ${res.status}`)
    const text = await res.text()
    const constants = parseConstants(text)
    if (!constants.length) throw new NistError("NIST returned a constants table with no readable rows.")
    datasetCache = { edition: editionOf(text), constants }
    return datasetCache
  } catch (e) {
    if (e instanceof NistError) throw e
    if ((e as Error).name === "AbortError") throw new NistError("NIST request timed out")
    throw new NistError(`NIST request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function fmtConstant(c: Constant): string {
  const unit = c.unit ? ` ${c.unit}` : ""
  const unc = c.uncertainty.startsWith("(") && c.uncertainty.endsWith(")") ? c.uncertainty : `(${c.uncertainty})`
  return `${c.quantity} — ${c.value}${unit} ${unc}`
}

export async function searchConstants(opts: { query: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").trim()
  if (!query) throw new NistError("query must not be empty")
  if (query.length > 100) throw new NistError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 15
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new NistError("limit must be an integer between 1 and 50")
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  const { edition, constants } = await loadDataset()
  const matched = constants.filter((c) => {
    const hay = c.quantity.toLowerCase()
    return tokens.every((t) => hay.includes(t))
  })
  if (!matched.length) {
    return `No CODATA ${edition} constants match "${query}". Try words like planck, electron, boltzmann, avogadro, magnetic or gravitational.`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `CODATA ${edition} constants matching "${query}" — ${matched.length} total${matched.length > shown.length ? `, showing first ${shown.length}` : ""}:`,
    "",
  ]
  for (const c of shown) lines.push(`- ${fmtConstant(c)}`)
  lines.push("", "Use get_constant with the exact quantity name for a single value.")
  return cap(lines.join("\n"))
}

export async function getConstant(opts: { name: string }): Promise<string> {
  const name = (opts.name ?? "").trim()
  if (!name) throw new NistError("name must not be empty")
  if (name.length > 120) throw new NistError("name must be 120 characters or fewer")
  const { edition, constants } = await loadDataset()
  const needle = name.toLowerCase()
  let hit = constants.find((c) => c.quantity.toLowerCase() === needle)
  if (!hit) {
    const matches = constants.filter((c) => c.quantity.toLowerCase().includes(needle))
    if (matches.length === 1) hit = matches[0]
    else if (matches.length > 1) {
      const candidates = matches.slice(0, 12).map((c) => `- ${c.quantity}`)
      const more = matches.length > candidates.length ? `\n- … and ${matches.length - candidates.length} more` : ""
      return `Multiple CODATA ${edition} constants match "${name}". Use one of these exact names:\n${candidates.join("\n")}${more}`
    }
  }
  if (!hit) return `No CODATA ${edition} constant named "${name}". Use search_constants to find quantity names.`
  const unit = hit.unit || "(dimensionless)"
  const lines = [
    `# ${hit.quantity}`,
    `Value: ${hit.value}`,
    `Uncertainty: ${hit.uncertainty}`,
    `Unit: ${unit}`,
    "",
    `Source: NIST CODATA ${edition}, https://physics.nist.gov/constants`,
  ]
  return cap(lines.join("\n"))
}

export async function listConstants(opts: { limit?: number; offset?: number } = {}): Promise<string> {
  const limit = opts.limit ?? 50
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new NistError("limit must be an integer between 1 and 100")
  const offset = opts.offset ?? 0
  if (!Number.isInteger(offset) || offset < 0) throw new NistError("offset must be an integer of 0 or more")
  const { edition, constants } = await loadDataset()
  if (offset >= constants.length) {
    return `No constants at offset ${offset} — the table has ${constants.length} entries.`
  }
  const shown = constants.slice(offset, offset + limit)
  const lines = [
    `CODATA ${edition} constants — ${constants.length} total, showing ${offset + 1}-${offset + shown.length}:`,
    "",
  ]
  for (const c of shown) lines.push(`- ${fmtConstant(c)}`)
  lines.push("", "Use search_constants to filter, or get_constant with an exact name.")
  return cap(lines.join("\n"))
}
