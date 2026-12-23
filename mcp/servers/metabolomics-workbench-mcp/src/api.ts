/**
 * Metabolomics Workbench REST API — keyless.
 * Base: https://www.metabolomicsworkbench.org/rest
 */
const BASE = "https://www.metabolomicsworkbench.org/rest"
const UA = "awesome-servers-mcp/1.0 (metabolomics-workbench-mcp)"
const MAX_TEXT = 18000

export class MbError extends Error {}

type Row = Record<string, unknown>

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

async function getJson(path: string): Promise<unknown> {
  const url = `${BASE}${path}`
  if (cache.has(url)) return cache.get(url)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) throw new MbError(`Metabolomics Workbench responded HTTP ${res.status}`)
    const raw = (await res.text()).trim()
    if (!raw.startsWith("{") && !raw.startsWith("[")) {
      throw new MbError("Metabolomics Workbench returned an unexpected response (not JSON).")
    }
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      throw new MbError("Metabolomics Workbench returned invalid JSON.")
    }
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof MbError) throw e
    if ((e as Error).name === "AbortError") throw new MbError("Metabolomics Workbench request timed out")
    throw new MbError(`Metabolomics Workbench request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

/** The API returns either one object, a numeric-keyed map ("1", "Row1") or an empty array. */
export function toItems(data: unknown): Row[] {
  if (Array.isArray(data)) return data.filter((x): x is Row => !!x && typeof x === "object")
  if (!data || typeof data !== "object") return []
  const obj = data as Record<string, unknown>
  const keys = Object.keys(obj)
  if (!keys.length) return []
  if (keys.every((k) => /^(Row)?\d+$/.test(k))) {
    return keys.map((k) => obj[k]).filter((x): x is Row => !!x && typeof x === "object")
  }
  return [obj]
}

function s(v: unknown): string {
  if (typeof v === "string") return v.trim()
  if (typeof v === "number" && Number.isFinite(v)) return String(v)
  return ""
}

function normalizeStudyId(raw: string): string {
  const id = (raw ?? "").trim().toUpperCase()
  if (!id) throw new MbError("study_id must not be empty")
  if (!/^ST\d{6}$/.test(id)) throw new MbError("study_id must look like ST000001 (ST followed by 6 digits)")
  return id
}

export async function searchStudies(opts: { keyword: string; limit?: number }): Promise<string> {
  const keyword = (opts.keyword ?? "").trim()
  if (!keyword) throw new MbError("keyword must not be empty")
  if (keyword.length > 100) throw new MbError("keyword must be 100 characters or fewer")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new MbError("limit must be an integer between 1 and 50")
  const data = await getJson(`/study/study_title/${encodeURIComponent(keyword)}/summary`)
  const items = toItems(data)
  if (!items.length) {
    return `No studies found with a title matching "${keyword}". Search matches study titles only — try a shorter or different keyword.`
  }
  const shown = items.slice(0, limit)
  const lines = [
    `Studies matching "${keyword}" — ${items.length} total${items.length > shown.length ? `, showing first ${shown.length}` : ""}`,
    "",
  ]
  for (const it of shown) {
    const meta: string[] = []
    if (s(it.species)) meta.push(s(it.species))
    if (s(it.analysis_type)) meta.push(s(it.analysis_type))
    if (s(it.number_of_samples)) meta.push(`${s(it.number_of_samples)} samples`)
    if (s(it.release_date)) meta.push(`released ${s(it.release_date)}`)
    let line = `- ${s(it.study_id) || "?"} — ${s(it.study_title) || "(untitled)"}`
    if (meta.length) line += ` — ${meta.join(" — ")}`
    lines.push(line)
  }
  lines.push("", "Use get_study with a study_id for details, or get_study_metabolites for measured metabolites.")
  return cap(lines.join("\n"))
}

export async function getStudy(opts: { study_id: string }): Promise<string> {
  const id = normalizeStudyId(opts.study_id)
  const rows = toItems(await getJson(`/study/study_id/${id}/summary`))
  if (!rows.length) return `No study found with id ${id}.`
  const r = rows[0]
  const lines = [`# ${id} — ${s(r.study_title) || "(untitled)"}`]
  const field = (label: string, key: string) => {
    if (s(r[key])) lines.push(`${label}: ${s(r[key])}`)
  }
  field("Species", "species")
  field("Institute", "institute")
  field("Analysis type", "analysis_type")
  field("Samples", "number_of_samples")
  field("Submitted", "submission_date")
  field("Released", "release_date")
  field("License", "license")
  field("URL", "study_url")
  lines.push("", "Use get_study_analysis for instruments and methods, or get_study_metabolites for measured metabolites.")
  return cap(lines.join("\n"))
}

export async function getStudyAnalysis(opts: { study_id: string }): Promise<string> {
  const id = normalizeStudyId(opts.study_id)
  const rows = toItems(await getJson(`/study/study_id/${id}/analysis`))
  if (!rows.length) return `No analysis records found for ${id}.`
  const lines = [`Analysis for ${id} — ${rows.length} analysis record(s)`, ""]
  for (const r of rows) {
    lines.push(`# ${s(r.analysis_id) || "analysis"} — ${s(r.analysis_summary) || "no summary"}`)
    for (const [k, v] of Object.entries(r)) {
      if (k === "study_id" || k === "analysis_id" || k === "analysis_summary") continue
      const value = s(v)
      if (value) lines.push(`- ${k}: ${value}`)
    }
    lines.push("")
  }
  lines.push("Source: Metabolomics Workbench, https://www.metabolomicsworkbench.org")
  return cap(lines.join("\n").replace(/\n+$/, ""))
}

export async function getStudyMetabolites(opts: { study_id: string; limit?: number }): Promise<string> {
  const id = normalizeStudyId(opts.study_id)
  const limit = opts.limit ?? 50
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new MbError("limit must be an integer between 1 and 200")
  const rows = toItems(await getJson(`/study/study_id/${id}/metabolites`))
  if (!rows.length) return `No metabolites listed for ${id}.`
  const analyses = new Set(rows.map((r) => s(r.analysis_id)).filter(Boolean))
  const shown = rows.slice(0, limit)
  const lines = [
    `Metabolites for ${id} — ${rows.length} total${analyses.size > 1 ? ` across ${analyses.size} analyses` : ""}${rows.length > shown.length ? `, showing first ${shown.length}` : ""}`,
    "",
  ]
  for (const r of shown) {
    const name = s(r.metabolite_name) || "?"
    const refmet = s(r.refmet_name)
    const refmetId = s(r.refmet_id)
    let line = `- ${name}`
    if (refmet && refmet !== name) line += ` -> ${refmet}`
    if (refmetId) line += ` (${refmetId})`
    if (analyses.size > 1 && s(r.analysis_id)) line += ` [${s(r.analysis_id)}]`
    lines.push(line)
  }
  lines.push("", "metabolite_name is the name used by the study; refmet_name is the standardized RefMet name.")
  return cap(lines.join("\n"))
}

export async function lookupMetabolite(opts: { name: string }): Promise<string> {
  const name = (opts.name ?? "").trim()
  if (!name) throw new MbError("name must not be empty")
  if (name.length > 100) throw new MbError("name must be 100 characters or fewer")
  const rows = toItems(await getJson(`/refmet/match/${encodeURIComponent(name)}`))
  const r = rows[0]
  if (!r || !s(r.refmet_name) || s(r.refmet_name) === "-") {
    return `No RefMet match for "${name}". Try a simpler metabolite name, e.g. "glucose" or "citric acid".`
  }
  const lines = [`RefMet match for "${name}":`]
  const field = (label: string, key: string) => {
    if (s(r[key]) && s(r[key]) !== "-") lines.push(`- ${label}: ${s(r[key])}`)
  }
  field("RefMet name", "refmet_name")
  field("Formula", "formula")
  field("Exact mass", "exactmass")
  field("Super class", "super_class")
  field("Main class", "main_class")
  field("Sub class", "sub_class")
  field("RefMet ID", "refmet_id")
  return cap(lines.join("\n"))
}

const COMPOUND_TYPES = ["formula", "regno", "inchi_key", "lm_id", "pubchem_cid", "hmdb_id", "kegg_id", "smiles", "abbrev"] as const

export async function lookupCompound(opts: { identifier_type: string; value: string; limit?: number }): Promise<string> {
  const type = (opts.identifier_type ?? "").trim().toLowerCase()
  if (!(COMPOUND_TYPES as readonly string[]).includes(type)) {
    throw new MbError(`identifier_type must be one of: ${COMPOUND_TYPES.join(", ")}`)
  }
  const value = (opts.value ?? "").trim()
  if (!value) throw new MbError("value must not be empty")
  if (value.length > 200) throw new MbError("value must be 200 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new MbError("limit must be an integer between 1 and 50")
  const rows = toItems(await getJson(`/compound/${type}/${encodeURIComponent(value)}/all`))
  if (!rows.length) return `No compound found in Metabolomics Workbench with ${type} "${value}".`
  const shown = rows.slice(0, limit)
  const lines = [
    `Compounds matching ${type} "${value}" — ${rows.length} total${rows.length > shown.length ? `, showing first ${shown.length}` : ""}`,
    "",
  ]
  for (const r of shown) {
    const name = s(r.name) || "Unnamed compound"
    let head = `- ${name} — regno ${s(r.regno) || "?"}`
    if (s(r.formula)) head += ` — ${s(r.formula)}`
    if (s(r.exactmass)) head += ` (exact mass ${s(r.exactmass)})`
    lines.push(head)
    if (s(r.sys_name) && s(r.sys_name) !== name) lines.push(`  - Systematic name: ${s(r.sys_name)}`)
    if (s(r.inchi_key)) lines.push(`  - InChIKey: ${s(r.inchi_key)}`)
    if (s(r.smiles)) lines.push(`  - SMILES: ${s(r.smiles)}`)
    const ids: string[] = []
    const idKeys: Array<[string, string]> = [
      ["PubChem CID", "pubchem_cid"],
      ["HMDB", "hmdb_id"],
      ["KEGG", "kegg_id"],
      ["ChEBI", "chebi_id"],
      ["MetaCyc", "metacyc_id"],
      ["LipidMaps", "lm_id"],
    ]
    for (const [label, key] of idKeys) {
      if (s(r[key])) ids.push(`${label}: ${s(r[key])}`)
    }
    if (ids.length) lines.push(`  - IDs: ${ids.join("; ")}`)
  }
  lines.push("", "Source: Metabolomics Workbench compound database, https://www.metabolomicsworkbench.org")
  return cap(lines.join("\n"))
}
