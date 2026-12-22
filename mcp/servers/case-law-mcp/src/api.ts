/**
 * US case law — Caselaw Access Project static files (static.case.law).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *   https://static.case.law/ReportersMetadata.json
 *   https://static.case.law/:reporter/
 *   https://static.case.law/:reporter/:volume/CasesMetadata.json
 *   https://static.case.law/:reporter/:volume/cases/:file.json
 *
 * Each reporter (for example U.S. Reports, slug `us`) has numbered volumes.
 * Each volume has a CasesMetadata.json index and one JSON file per case,
 * with the full opinion text.
 */
const BASE = "https://static.case.law"
const UA = "awesome-servers-mcp/1.0 (case-law-mcp)"
const MAX_TEXT = 18000

export class CaseLawError extends Error {}

interface Jurisdiction {
  id?: number
  name?: string
  name_long?: string
}

export interface Reporter {
  id?: number
  slug?: string
  short_name?: string
  full_name?: string
  start_year?: number
  end_year?: number
  jurisdictions?: Jurisdiction[]
}

interface CaseMeta {
  id?: number
  name?: string
  name_abbreviation?: string
  decision_date?: string
  docket_number?: string
  first_page?: string
  last_page?: string
  citations?: Array<{ type?: string; cite?: string }>
  court?: { name?: string; name_abbreviation?: string }
  jurisdiction?: { name?: string; name_long?: string }
  file_name?: string
}

interface CaseDetail extends CaseMeta {
  casebody?: {
    opinions?: Array<{ author?: string; text?: string; type?: string }>
    head_matter?: string
  }
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getText(url: string): Promise<string> {
  const hit = cache.get(url)
  if (typeof hit === "string") return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "text/html, application/json;q=0.9", "user-agent": UA },
    })
    if (!res.ok) throw new CaseLawError(`Case.law responded HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) throw new CaseLawError("Case.law returned an empty page")
    cache.set(url, text)
    return text
  } catch (e) {
    if (e instanceof CaseLawError) throw e
    if ((e as Error).name === "AbortError") throw new CaseLawError("Case.law request timed out")
    throw new CaseLawError(`Case.law request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function getJson<T>(url: string): Promise<T> {
  const hit = cache.get(url)
  if (hit !== undefined) return hit as T
  const text = await getText(url)
  try {
    const data = JSON.parse(text) as T
    cache.set(url, data)
    return data
  } catch {
    throw new CaseLawError("Case.law returned invalid JSON")
  }
}

async function loadReporters(): Promise<Reporter[]> {
  const data = await getJson<unknown>(`${BASE}/ReportersMetadata.json`)
  if (!Array.isArray(data) || !data.length) throw new CaseLawError("Case.law returned invalid reporter metadata")
  return data as Reporter[]
}

async function resolveReporter(input: string): Promise<Reporter & { slug: string }> {
  const raw = (input ?? "").trim()
  if (!raw) throw new CaseLawError("reporter must not be empty")
  const reporters = await loadReporters()
  const lower = raw.toLowerCase()
  const found =
    reporters.find((r) => r.slug?.toLowerCase() === lower) ?? reporters.find((r) => r.short_name?.toLowerCase() === lower)
  if (!found || !found.slug) throw new CaseLawError(`unknown reporter "${input}"; use list_reporters to find its slug`)
  return found as Reporter & { slug: string }
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function validateVolume(volume: number): number {
  if (!Number.isInteger(volume) || volume < 1 || volume > 9999) {
    throw new CaseLawError("volume must be an integer between 1 and 9999")
  }
  return volume
}

async function loadCases(reporter: Reporter & { slug: string }, volume: number): Promise<CaseMeta[]> {
  const data = await getJson<unknown>(`${BASE}/${reporter.slug}/${volume}/CasesMetadata.json`)
  if (!Array.isArray(data) || !data.length) {
    throw new CaseLawError(`Case.law returned no cases for ${reporter.slug} volume ${volume}`)
  }
  return data as CaseMeta[]
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; open the source link for the full text]`
}

function normalize(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export async function listReporters(opts: { query?: string; jurisdiction?: string; limit?: number }): Promise<string> {
  const limit = opts.limit ?? 40
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new CaseLawError("limit must be an integer between 1 and 100")
  const queryRaw = (opts.query ?? "").trim()
  const jurRaw = (opts.jurisdiction ?? "").trim()
  const query = queryRaw.toLowerCase()
  const jur = jurRaw.toLowerCase()
  if (queryRaw.length > 100) throw new CaseLawError("query must be 100 characters or fewer")
  if (jurRaw.length > 100) throw new CaseLawError("jurisdiction must be 100 characters or fewer")
  const reporters = await loadReporters()
  const matched = reporters.filter((r) => {
    if (query) {
      const hay = `${r.slug ?? ""} ${r.short_name ?? ""} ${r.full_name ?? ""}`.toLowerCase()
      if (!hay.includes(query)) return false
    }
    if (jur) {
      const names = (r.jurisdictions ?? []).map((j) => `${j.name ?? ""} ${j.name_long ?? ""}`).join(" ").toLowerCase()
      if (!names.includes(jur)) return false
    }
    return Boolean(r.slug)
  })
  if (!matched.length) {
    const what = [query ? `query "${queryRaw}"` : "", jur ? `jurisdiction "${jurRaw}"` : ""].filter(Boolean).join(" and ")
    return `No reporters match ${what}. Call list_reporters with no filters to see all ${reporters.length}.`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `Case.law reporters — ${matched.length} match${matched.length === 1 ? "" : "es"} of ${reporters.length}${matched.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const r of shown) {
    const years = r.start_year || r.end_year ? ` (${r.start_year ?? "?"}–${r.end_year ?? "?"})` : ""
    const names = (r.jurisdictions ?? []).map((j) => j.name_long ?? j.name).filter(Boolean).join(", ")
    lines.push(`${r.slug} — ${r.short_name ?? "?"} — ${r.full_name ?? "?"}${years}${names ? ` · ${names}` : ""}`)
  }
  lines.push("", "Use list_volumes with a reporter slug to see its volumes.")
  return cap(lines.join("\n"))
}

export async function listVolumes(opts: { reporter: string }): Promise<string> {
  const reporter = await resolveReporter(opts.reporter)
  const html = await getText(`${BASE}/${reporter.slug}/`)
  const re = new RegExp(`href=['"]https://static\\.case\\.law/${escapeRegex(reporter.slug)}/(\\d+)/['"]`, "g")
  const numbers = new Set<number>()
  for (const m of html.matchAll(re)) numbers.add(Number(m[1]))
  const volumes = [...numbers].filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b)
  if (!volumes.length) throw new CaseLawError(`Case.law returned no volumes for reporter ${reporter.slug}`)
  const lines = [`${reporter.short_name ?? reporter.slug} (${reporter.full_name ?? reporter.slug}) — ${volumes.length} volumes`, ""]
  let line = ""
  for (const v of volumes) {
    const next = line ? `${line}, ${v}` : String(v)
    if (next.length > 90 && line) {
      lines.push(line)
      line = String(v)
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  lines.push("", `Call list_cases with reporter="${reporter.slug}" and a volume number.`)
  return cap(lines.join("\n"))
}

export async function listCases(opts: { reporter: string; volume: number; limit?: number; offset?: number }): Promise<string> {
  const reporter = await resolveReporter(opts.reporter)
  const volume = validateVolume(opts.volume)
  const limit = opts.limit ?? 30
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new CaseLawError("limit must be an integer between 1 and 100")
  const offset = opts.offset ?? 0
  if (!Number.isInteger(offset) || offset < 0) throw new CaseLawError("offset must be a non-negative integer")
  const meta = await loadCases(reporter, volume)
  const page = meta.slice(offset, offset + limit)
  if (!page.length) return `No cases at offset ${offset} in ${reporter.short_name ?? reporter.slug} volume ${volume} (${meta.length} cases total).`
  const lines = [
    `${reporter.short_name ?? reporter.slug} volume ${volume} — ${meta.length} cases${offset || meta.length > page.length ? ` (showing ${offset + 1}–${offset + page.length})` : ""}`,
    "",
  ]
  for (const c of page) {
    const cite = c.citations?.[0]?.cite ?? `${reporter.short_name ?? reporter.slug} ${volume}`
    lines.push(
      `${c.file_name ?? "?"} — ${c.name_abbreviation ?? c.name ?? "?"} (${c.decision_date ?? "n.d."}) — p. ${c.first_page ?? "?"} — ${cite} — ${c.court?.name_abbreviation ?? c.court?.name ?? "court not listed"}`
    )
  }
  lines.push(
    "",
    `Call get_case with reporter="${reporter.slug}", volume=${volume} and case set to a file name (e.g. "${meta[0].file_name ?? "0001-01"}") or a first page number.`
  )
  return cap(lines.join("\n"))
}

export async function getCase(opts: { reporter: string; volume: number; case: string }): Promise<string> {
  const reporter = await resolveReporter(opts.reporter)
  const volume = validateVolume(opts.volume)
  const ref = (opts.case ?? "").trim().replace(/\.json$/i, "")
  if (!ref) throw new CaseLawError("case must not be empty")
  if (ref.length > 200) throw new CaseLawError("case must be 200 characters or fewer")
  const meta = await loadCases(reporter, volume)
  let found = meta.find((c) => (c.file_name ?? "").toLowerCase() === ref.toLowerCase())
  if (!found) found = meta.find((c) => String(c.first_page ?? "") === ref)
  if (!found) {
    const byName = meta.filter((c) => `${c.name ?? ""} ${c.name_abbreviation ?? ""}`.toLowerCase().includes(ref.toLowerCase()))
    if (byName.length > 1) {
      throw new CaseLawError(`"${ref}" matches ${byName.length} cases; use a file name or first page from list_cases`)
    }
    found = byName[0]
  }
  if (!found || !found.file_name) {
    throw new CaseLawError(`case "${opts.case}" not found in ${reporter.short_name ?? reporter.slug} volume ${volume}; use list_cases to see file names`)
  }
  const detail = await getJson<CaseDetail>(`${BASE}/${reporter.slug}/${volume}/cases/${found.file_name}.json`)
  const merged: CaseDetail = { ...found, ...detail }
  const opinions = merged.casebody?.opinions ?? []
  const parts: string[] = []
  for (let i = 0; i < opinions.length; i++) {
    const text = normalize(String(opinions[i].text ?? ""))
    if (!text) continue
    if (opinions.length > 1 || opinions[i].author) {
      const label = [opinions[i].author, opinions[i].type].filter(Boolean).join(", ")
      parts.push(`## Opinion ${i + 1}${label ? ` (${label})` : ""}\n\n${text}`)
    } else {
      parts.push(text)
    }
  }
  let body = parts.join("\n\n")
  if (!body) body = normalize(String(merged.casebody?.head_matter ?? ""))
  if (!body) throw new CaseLawError(`Case.law returned no opinion text for ${found.file_name}`)
  const citations = (merged.citations ?? []).map((c) => c.cite).filter(Boolean).join("; ")
  const lines = [
    `# ${merged.name_abbreviation ?? merged.name ?? "Case"}${merged.name && merged.name_abbreviation && merged.name_abbreviation !== merged.name ? ` (${merged.name})` : ""}`,
    `Decision date: ${merged.decision_date ?? "unknown"}`,
    `Reporter: ${reporter.short_name ?? reporter.slug} ${volume}, p. ${merged.first_page ?? "?"}${merged.last_page ? `–${merged.last_page}` : ""}`,
  ]
  if (citations) lines.push(`Citations: ${citations}`)
  if (merged.court?.name) lines.push(`Court: ${merged.court.name}${merged.court.name_abbreviation ? ` (${merged.court.name_abbreviation})` : ""}`)
  if (merged.jurisdiction?.name_long ?? merged.jurisdiction?.name) {
    lines.push(`Jurisdiction: ${merged.jurisdiction?.name_long ?? merged.jurisdiction?.name}`)
  }
  if (merged.docket_number) lines.push(`Docket: ${merged.docket_number}`)
  lines.push(`Source: ${BASE}/${reporter.slug}/${volume}/cases/${found.file_name}.json`, "", body)
  return cap(lines.join("\n"))
}
