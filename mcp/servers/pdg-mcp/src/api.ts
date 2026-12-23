/**
 * Particle Data Group (PDG) API — keyless.
 * Base: https://pdgapi.lbl.gov  (docs: https://pdg.lbl.gov/api)
 *
 * Endpoints: /info, /summaries/<PDGID>[/<EDITION>], /listings/<PDGID>[/<EDITION>]
 * The API allows fewer than 2 requests per second; each tool call makes one request.
 */
const BASE = "https://pdgapi.lbl.gov"
const UA = "awesome-servers-mcp/1.0 (pdg-mcp)"
const MAX_TEXT = 18000

export class PdgError extends Error {}

interface PdgValue {
  value?: number
  error_positive?: number
  error_negative?: number
  value_text?: string
  unit?: string
  scale_factor?: number
  type?: string
}

interface SummaryItem {
  pdgid?: string
  description?: string
  mode_number?: number
  pdg_values?: PdgValue[]
}

interface MeasurementValue {
  column_name?: string
  value?: number
  value_text?: string
  display_value_text?: string
  unit?: string
  used_in_average?: boolean
  used_in_fit?: boolean
}

interface Measurement {
  document_id?: string
  publication_name?: string
  publication_year?: number
  doi?: string
  inspire_id?: string
  title?: string
  technique?: string
  comment?: string
  measurement_values?: MeasurementValue[]
}

interface ListingGroup {
  pdgid?: string
  description?: string
  note?: string
  measurements?: Measurement[]
}

/** Common particles verified against the PDG API (summaries return HTTP 200). */
const PARTICLES: Array<[string, string, string]> = [
  ["S001", "nu_e", "electron neutrino"],
  ["S002", "nu_mu", "muon neutrino"],
  ["S003", "e", "electron"],
  ["S004", "mu", "muon"],
  ["S007", "N_neutrino", "number of neutrino types"],
  ["S008", "pi+-", "charged pion"],
  ["S009", "pi0", "neutral pion"],
  ["S010", "K+-", "charged kaon"],
  ["S011", "K0", "neutral kaon"],
  ["S012", "K(S)0", "K-short"],
  ["S013", "K(L)0", "K-long"],
  ["S014", "eta", "eta meson"],
  ["S016", "p", "proton"],
  ["S017", "n", "neutron"],
  ["S018", "Lambda", "Lambda baryon"],
  ["S019", "Sigma+", "Sigma+ baryon"],
  ["S020", "Sigma-", "Sigma- baryon"],
  ["S021", "Sigma0", "Sigma0 baryon"],
  ["S022", "Xi-", "Xi- baryon"],
  ["S023", "Xi0", "Xi0 baryon"],
  ["S024", "Omega-", "Omega- baryon"],
  ["S031", "D+-", "charged D meson"],
  ["S032", "D0", "neutral D meson"],
  ["S033", "Lambda_c()+", "charmed Lambda baryon"],
  ["S034", "D_s()+", "strange D meson"],
  ["S035", "tau", "tau lepton"],
  ["S036", "nu_tau", "tau neutrino"],
  ["S040", "Lambda_b0", "bottom Lambda baryon"],
  ["S041", "B+-", "charged B meson"],
  ["S042", "B0", "neutral B meson"],
  ["S043", "W", "W boson"],
  ["S044", "Z", "Z boson"],
  ["S045", "Xi_c()+", "charmed Xi baryon"],
  ["S047", "Omega_c0", "charmed Omega baryon"],
  ["S048", "Xi_c0", "charmed Xi baryon"],
  ["S126", "H", "Higgs boson"],
]

const cache = new Map<string, Record<string, unknown>>()

export function resetCache(): void {
  cache.clear()
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function cleanText(s: string | undefined, max = 100000): string {
  const t = (s ?? "").replace(/\s+/g, " ").trim()
  return t.length > max ? `${t.slice(0, max)}…` : t
}

export function normalizePdgId(raw: string): string {
  const id = (raw ?? "").trim().toUpperCase()
  if (!id) throw new PdgError("pdgid must not be empty")
  if (id.length > 40) throw new PdgError("pdgid must be 40 characters or fewer")
  if (!/^[A-Z]\d{3}[A-Z0-9()._+-]*$/.test(id)) {
    throw new PdgError("pdgid must look like S126M, S008 or S008.1 (letter, 3 digits, optional suffix)")
  }
  return id
}

function normalizeEdition(raw: string | undefined): string | null {
  if (raw === undefined || raw === null || raw === "") return null
  const e = String(raw).trim()
  if (!/^\d{4}$/.test(e) || Number(e) < 1900 || Number(e) > 2199) {
    throw new PdgError("edition must be a 4-digit year between 1900 and 2199 (e.g. 2024); omit it for the latest edition")
  }
  return e
}

async function pdgGet(path: string): Promise<Record<string, unknown>> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "accept-encoding": "gzip", "user-agent": UA },
    })
    const raw = await res.text()
    let parsed: Record<string, unknown> | null = null
    try {
      const j = JSON.parse(raw) as unknown
      if (j && typeof j === "object" && !Array.isArray(j)) parsed = j as Record<string, unknown>
    } catch {
      parsed = null
    }
    const status = typeof parsed?.status_code === "number" ? (parsed.status_code as number) : res.status
    if (!res.ok || status >= 400 || !parsed) {
      const msg = typeof parsed?.status_message === "string" && parsed.status_message ? parsed.status_message : `HTTP ${res.status}`
      const hint = msg === "Server error" ? " — check that the PDG ID exists (e.g. S126M, S008); the API reports 500 for unknown IDs" : ""
      throw new PdgError(`PDG API: ${msg}${hint}`)
    }
    cache.set(url, parsed)
    return parsed
  } catch (e) {
    if (e instanceof PdgError) throw e
    if ((e as Error).name === "AbortError") throw new PdgError("PDG API request timed out")
    throw new PdgError(`PDG API request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function fmtPdgValue(pv: PdgValue): string {
  const type = pv.type ? `${pv.type}: ` : ""
  const text = pv.value_text ?? (typeof pv.value === "number" ? String(pv.value) : "?")
  const unit = pv.unit ? ` ${pv.unit}` : ""
  const sf = typeof pv.scale_factor === "number" && pv.scale_factor > 1 ? ` (scale factor ${pv.scale_factor.toFixed(2)})` : ""
  return `${type}${text}${unit}${sf}`
}

function summaryItemLabel(it: SummaryItem): string {
  const id = it.pdgid ?? ""
  const desc = it.description ?? ""
  if (id && desc) return `${id} — ${desc}`
  return id || desc || "?"
}

export async function getInfo(): Promise<string> {
  const data = await pdgGet("/info")
  const citation = cleanText(String(data.citation ?? "")).replace(/<[^>]+>/g, "")
  const lines = [`Particle Data Group API — edition ${String(data.edition ?? "?")}`]
  if (data.data_release_timestamp) lines.push(`Data release: ${String(data.data_release_timestamp)}`)
  if (citation) lines.push(`Citation: ${citation}`)
  if (data.license) lines.push(`License: ${String(data.license)}`)
  if (data.about) lines.push(`About: ${String(data.about)}`)
  lines.push("", "Source: Particle Data Group, https://pdg.lbl.gov/api")
  return cap(lines.join("\n"))
}

export async function searchParticles(opts: { query: string }): Promise<string> {
  const query = (opts.query ?? "").trim().toLowerCase()
  if (!query) throw new PdgError("query must not be empty")
  if (query.length > 50) throw new PdgError("query must be 50 characters or fewer")
  const matched = PARTICLES.filter(([id, name, desc]) => `${id} ${name} ${desc}`.toLowerCase().includes(query))
  if (!matched.length) {
    return `No particles match "${query}" in the built-in index of ${PARTICLES.length} common particles. Try a symbol like pi, K, B, D, mu, tau, W, Z or Higgs; for other entries use a PDG ID from pdg.lbl.gov.`
  }
  const lines = [`Particles matching "${query}" — ${matched.length} of ${PARTICLES.length}:`, ""]
  for (const [id, name, desc] of matched) lines.push(`- ${id} — ${name} — ${desc}`)
  lines.push("", "Use get_summary or get_listing with a PDG ID for values and measurements.")
  return cap(lines.join("\n"))
}

export async function getSummary(opts: { pdgid: string; edition?: string }): Promise<string> {
  const id = normalizePdgId(opts.pdgid)
  const edition = normalizeEdition(opts.edition)
  const data = await pdgGet(`/summaries/${encodeURIComponent(id)}${edition ? `/${edition}` : ""}`)
  const desc = typeof data.description === "string" ? data.description : ""
  const editionOut = typeof data.edition === "string" ? data.edition : edition ?? ""
  const lines = [`# ${desc || id} — ${id}${editionOut ? ` (edition ${editionOut})` : ""}`]

  const values = Array.isArray(data.pdg_values) ? (data.pdg_values as PdgValue[]) : []
  if (values.length) {
    lines.push("")
    for (const pv of values) lines.push(`- ${fmtPdgValue(pv)}`)
  } else if (data.summaries && typeof data.summaries === "object") {
    const s = data.summaries as { properties?: SummaryItem[]; branching_fractions?: SummaryItem[] }
    const props = (s.properties ?? []).filter((it) => it && Array.isArray(it.pdg_values) && it.pdg_values.length > 0)
    const brs = (s.branching_fractions ?? []).filter((it) => it && Array.isArray(it.pdg_values) && it.pdg_values.length > 0)
    if (props.length) {
      lines.push("", "Properties:")
      for (const it of props) {
        lines.push(`- ${summaryItemLabel(it)}: ${(it.pdg_values as PdgValue[]).map(fmtPdgValue).join(" | ")}`)
      }
    }
    if (brs.length) {
      lines.push("", "Branching fractions:")
      for (const it of brs) {
        const mode = typeof it.mode_number === "number" ? `${it.mode_number}. ` : ""
        lines.push(`- ${mode}${summaryItemLabel(it)}: ${(it.pdg_values as PdgValue[]).map(fmtPdgValue).join(" | ")}`)
      }
    }
    if (!props.length && !brs.length) {
      lines.push(
        "",
        "No numeric summaries are listed for this PDG ID. Try get_listing for measurements, or another PDG ID (search_particles lists common particles)."
      )
    }
  } else {
    lines.push("", "No numeric summary found for this PDG ID.")
  }
  lines.push("", "Source: Particle Data Group API, https://pdg.lbl.gov/api")
  return cap(lines.join("\n"))
}

function measurementLines(m: Measurement, n: number): string[] {
  const head: string[] = []
  const doc = (m.document_id ?? "").trim()
  if (doc) head.push(doc)
  const pub = [m.publication_name, m.publication_year ? `(${m.publication_year})` : ""].filter(Boolean).join(" ")
  if (pub) head.push(pub)
  if (m.technique) head.push(m.technique)
  const out = [`${n}. ${head.join(" — ") || "measurement"}`]
  if (m.title) out.push(`   Title: ${cleanText(m.title)}`)
  if (m.comment) out.push(`   Comment: ${cleanText(m.comment)}`)
  for (const mv of m.measurement_values ?? []) {
    const val =
      mv.display_value_text ?? mv.value_text ?? (typeof mv.value === "number" ? String(mv.value) : "?")
    const unit = mv.unit ? ` ${mv.unit}` : ""
    const flags: string[] = []
    if (mv.used_in_average) flags.push("used in average")
    if (mv.used_in_fit) flags.push("used in fit")
    const flagText = flags.length ? ` [${flags.join(", ")}]` : ""
    out.push(`   ${mv.column_name || "VALUE"}: ${val}${unit}${flagText}`)
  }
  const refs: string[] = []
  if (m.doi) refs.push(`DOI: ${m.doi}`)
  if (m.inspire_id) refs.push(`INSPIRE: ${String(m.inspire_id).trim()}`)
  if (refs.length) out.push(`   ${refs.join(" | ")}`)
  return out
}

export async function getListing(opts: { pdgid: string; edition?: string; limit?: number }): Promise<string> {
  const id = normalizePdgId(opts.pdgid)
  const edition = normalizeEdition(opts.edition)
  const limit = opts.limit ?? 8
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new PdgError("limit must be an integer between 1 and 50")
  const data = await pdgGet(`/listings/${encodeURIComponent(id)}${edition ? `/${edition}` : ""}`)
  const desc = typeof data.description === "string" ? data.description : ""
  const editionOut = typeof data.edition === "string" ? data.edition : edition ?? ""
  const lines = [`# Listings for ${id}${desc && desc !== id ? ` — ${desc}` : ""}${editionOut ? ` (edition ${editionOut})` : ""}`]
  const parentId = typeof data.parent_pdgid === "string" ? data.parent_pdgid : ""
  const parentDesc = typeof data.parent_description === "string" ? data.parent_description : ""
  if (parentId && parentId !== id) lines.push(`Parent: ${parentId}${parentDesc && parentDesc !== parentId ? ` — ${parentDesc}` : ""}`)

  const direct: ListingGroup[] = Array.isArray(data.measurements) ? [{ measurements: data.measurements as Measurement[] }] : []
  const related: ListingGroup[] = Array.isArray(data.related_data)
    ? (data.related_data as ListingGroup[]).filter((g) => g && Array.isArray(g.measurements) && g.measurements.length > 0)
    : []
  const sections = direct.some((g) => (g.measurements ?? []).length > 0) ? direct : related
  const total = sections.reduce((n, g) => n + (g.measurements ?? []).length, 0)
  if (!total) {
    lines.push(
      "",
      `No measurements listed for ${id}. If this is a particle or index entry, pick a property or branching-fraction PDG ID from get_summary and call get_listing on that.`
    )
    return cap(lines.join("\n"))
  }
  lines[0] += ` — ${total} measurement(s)${total > limit ? `, showing first ${limit}` : ""}`
  let shown = 0
  let done = false
  for (const g of sections) {
    if (done) break
    if (g.pdgid) {
      lines.push("", `## ${g.pdgid}${g.description ? ` — ${g.description}` : ""}`)
      const note = cleanText(g.note, 300)
      if (note) lines.push(`Note: ${note}`)
    }
    lines.push("")
    for (const m of g.measurements ?? []) {
      if (shown >= limit) {
        done = true
        break
      }
      shown += 1
      lines.push(...measurementLines(m, shown))
    }
  }
  lines.push("", "Source: Particle Data Group API, https://pdg.lbl.gov/api")
  return cap(lines.join("\n"))
}
