/**
 * World Spider Catalog — keyless daily CSV export.
 * Source: https://wsc.nmbe.ch/dataresources links to /resources/species_export_YYYYMMDD.csv
 *
 * The export has one row per species (or subspecies) with quoted CSV fields:
 * speciesId,species_legacy_id,species_lsid,family,genus,species,subspecies,author,year,parentheses,distribution
 */
const BASE_URL = "https://wsc.nmbe.ch"
const RESOURCES_URL = `${BASE_URL}/dataresources`
const UA = "awesome-servers-mcp/1.0 (world-spider-catalog-mcp)"
const MAX_TEXT = 18000

export class WscError extends Error {}

export interface Species {
  id: number
  legacyId: string
  lsid: string
  family: string
  genus: string
  species: string
  subspecies: string
  author: string
  year: string
  parenthesized: boolean
  distribution: string
}

let speciesCache: Species[] | null = null

export function resetCache(): void {
  speciesCache = null
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

async function fetchText(url: string, timeoutMs: number): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "text/html,text/csv,*/*", "user-agent": UA } })
    if (!res.ok) throw new WscError(`World Spider Catalog responded HTTP ${res.status}`)
    return await res.text()
  } catch (e) {
    if (e instanceof WscError) throw e
    if ((e as Error).name === "AbortError") throw new WscError("World Spider Catalog request timed out")
    throw new WscError(`World Spider Catalog request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      row.push(field)
      field = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      row.push(field)
      field = ""
      if (row.length > 1 || row[0] !== "") rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.length > 1 || row[0] !== "") rows.push(row)
  }
  return rows
}

export function parseSpeciesCsv(text: string): Species[] {
  const rows = parseCsv(text)
  if (rows.length < 2) throw new WscError("World Spider Catalog CSV has no data rows")
  const header = rows[0].map((h) => h.trim())
  const col = (name: string): number => header.indexOf(name)
  const required = ["speciesId", "family", "genus", "species", "distribution"]
  for (const name of required) {
    if (col(name) === -1) throw new WscError(`World Spider Catalog CSV header is missing column "${name}"`)
  }
  const out: Species[] = []
  for (const r of rows.slice(1)) {
    const id = Number.parseInt(r[col("speciesId")] ?? "", 10)
    if (!Number.isInteger(id) || id < 1) continue
    const cell = (name: string): string => {
      const i = col(name)
      return i === -1 ? "" : (r[i] ?? "").trim()
    }
    out.push({
      id,
      legacyId: cell("species_legacy_id"),
      lsid: cell("species_lsid"),
      family: cell("family"),
      genus: cell("genus"),
      species: cell("species"),
      subspecies: cell("subspecies"),
      author: cell("author"),
      year: cell("year"),
      parenthesized: cell("parentheses") === "1",
      distribution: cell("distribution"),
    })
  }
  if (!out.length) throw new WscError("World Spider Catalog CSV has no readable species rows")
  return out
}

async function loadSpecies(): Promise<Species[]> {
  if (speciesCache) return speciesCache
  const page = await fetchText(RESOURCES_URL, 30000)
  const links = [...page.matchAll(/\/resources\/species_export_\d+\.csv/g)].map((m) => m[0])
  if (!links.length) throw new WscError("World Spider Catalog data resources page has no species export CSV link")
  const csv = await fetchText(`${BASE_URL}${links[links.length - 1]}`, 60000)
  speciesCache = parseSpeciesCsv(csv)
  return speciesCache
}

function fullName(s: Species): string {
  return `${s.genus} ${s.species}${s.subspecies ? ` ${s.subspecies}` : ""}`
}

function citation(s: Species): string {
  const c = `${s.author}, ${s.year}`
  return s.parenthesized ? `(${c})` : c
}

function fmtEntry(s: Species): string {
  return `- ${fullName(s)} ${citation(s)} — ${s.family} — ${s.distribution || "distribution unknown"} [id ${s.id}]`
}

export async function searchSpecies(opts: { query: string; family?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").trim()
  if (!query) throw new WscError("query must not be empty")
  if (query.length > 100) throw new WscError("query must be 100 characters or fewer")
  const family = (opts.family ?? "").trim()
  if (family.length > 60) throw new WscError("family must be 60 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new WscError("limit must be an integer between 1 and 50")
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  const familyNeedle = family.toLowerCase()
  const species = await loadSpecies()
  const matched = species.filter((s) => {
    if (familyNeedle && s.family.toLowerCase() !== familyNeedle) return false
    const hay = `${s.genus} ${s.species} ${s.subspecies} ${s.author} ${s.year} ${s.family} ${s.distribution}`.toLowerCase()
    return tokens.every((t) => hay.includes(t))
  })
  const filterNote = family ? ` in family ${family}` : ""
  if (!matched.length) {
    return `No World Spider Catalog species match "${query}"${filterNote}. Try a genus or family name, or use list_families to see family names.`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `World Spider Catalog matches for "${query}"${filterNote} — ${matched.length} total${matched.length > shown.length ? `, showing first ${shown.length}` : ""}:`,
    "",
  ]
  for (const s of shown) lines.push(fmtEntry(s))
  lines.push("", "Use get_species with an id for full details.")
  return cap(lines.join("\n"))
}

export async function getSpecies(opts: { id: number }): Promise<string> {
  const id = opts.id
  if (!Number.isInteger(id) || id < 1) throw new WscError("id must be a positive integer")
  const species = await loadSpecies()
  const hits = species.filter((s) => s.id === id)
  if (!hits.length) {
    return `No World Spider Catalog species with id ${id}. Use search_species to find an id.`
  }
  const blocks = hits.map((s) => {
    const lines = [
      `# ${fullName(s)} ${citation(s)}`,
      `Family: ${s.family}`,
      `Genus: ${s.genus}`,
      `Species: ${s.species}`,
    ]
    if (s.subspecies) lines.push(`Subspecies: ${s.subspecies}`)
    lines.push(
      `Author: ${s.author}`,
      `Year: ${s.year}`,
      `Distribution: ${s.distribution || "unknown"}`,
      `LSID: ${s.lsid}`,
      `WSC id: ${s.id}`
    )
    if (s.legacyId) lines.push(`Legacy id: ${s.legacyId}`)
    lines.push(`Page: ${BASE_URL}/spec-data/${s.id}`)
    return lines.join("\n")
  })
  return cap(blocks.join("\n\n"))
}

export async function listFamilies(): Promise<string> {
  const species = await loadSpecies()
  const counts = new Map<string, number>()
  for (const s of species) counts.set(s.family, (counts.get(s.family) ?? 0) + 1)
  const names = [...counts.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const lines = [`World Spider Catalog families — ${names.length} families, ${species.length} entries:`, ""]
  for (const name of names) lines.push(`- ${name} (${counts.get(name)} entries)`)
  lines.push("", "Use search_species with a family name to list its species.")
  return cap(lines.join("\n"))
}
