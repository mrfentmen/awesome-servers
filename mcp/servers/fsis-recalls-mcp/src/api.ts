/**
 * USDA Food Safety and Inspection Service (FSIS) recall alerts API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Source: https://www.fsis.usda.gov/fsis/api/recall/v/1
 * Covers meat, poultry and egg product recalls and public health alerts.
 */
const API_URL = "https://www.fsis.usda.gov/fsis/api/recall/v/1"
const UA = "awesome-servers-mcp/1.0 (fsis-recalls-mcp)"
const MAX_TEXT = 18000

export class FsisError extends Error {}

interface FsisRecall {
  field_title?: string
  field_recall_number_export?: string
  field_recall_number?: string
  field_recall_url?: string
  field_active_notice?: string
  field_states?: unknown
  field_archive_recall?: string
  field_distro_list?: unknown
  field_establishment?: unknown
  field_risk_level?: string
  field_recall_classification?: string
  field_recall_date?: string
  field_recall_reason?: unknown
  field_recall_type?: string
  field_related_to_outbreak?: string
  field_summary?: string
  field_product_items?: unknown
  field_qty_recovered?: string
  field_last_modified_date?: string
  field_year?: string | number
}

let cached: FsisRecall[] | null = null

export function resetCache(): void {
  cached = null
}

async function loadRecalls(): Promise<FsisRecall[]> {
  if (cached) return cached
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45000)
  try {
    const res = await fetch(API_URL, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) throw new FsisError(`FSIS responded HTTP ${res.status}`)
    const data = (await res.json()) as unknown
    if (!Array.isArray(data) || !data.length) throw new FsisError("FSIS returned invalid recall data")
    cached = data as FsisRecall[]
    return cached
  } catch (e) {
    if (e instanceof FsisError) throw e
    if ((e as Error).name === "AbortError") throw new FsisError("FSIS request timed out")
    throw new FsisError(`FSIS request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function str(v: unknown): string {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : ""
}

function listOf(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => str(x).trim()).filter(Boolean)
  const s = str(v).trim()
  return s ? [s] : []
}

function htmlToText(html: string): string {
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*\/\s*p\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function recallNumber(r: FsisRecall): string {
  return str(r.field_recall_number_export) || str(r.field_recall_number) || "?"
}

function recallDate(r: FsisRecall): string {
  const d = str(r.field_recall_date)
  return d || "date n/a"
}

function recallYear(r: FsisRecall): string {
  const y = str(r.field_year)
  if (y) return y
  return str(r.field_recall_date).slice(0, 4)
}

function classification(r: FsisRecall): string {
  return str(r.field_recall_classification) || str(r.field_risk_level) || str(r.field_recall_type) || "?"
}

function matchesWord(hay: string, needle: string): boolean {
  let idx = hay.indexOf(needle)
  while (idx >= 0) {
    const before = idx === 0 ? "" : hay[idx - 1]
    const after = hay[idx + needle.length] ?? ""
    if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) return true
    idx = hay.indexOf(needle, idx + 1)
  }
  return false
}

function isActive(r: FsisRecall): boolean {
  return str(r.field_active_notice).toLowerCase() === "true" && str(r.field_archive_recall).toLowerCase() !== "true"
}

function summaryLine(r: FsisRecall): string {
  const est = listOf(r.field_establishment)
  const estText = est.length ? ` — ${est[0]}${est.length > 1 ? " et al." : ""}` : ""
  return `- ${recallNumber(r)} — ${recallDate(r)} — ${classification(r)}${isActive(r) ? " [ACTIVE]" : ""} — ${str(r.field_title) || "(untitled)"}${estText}`
}

function byNewest(a: FsisRecall, b: FsisRecall): number {
  const cmp = str(b.field_recall_date).localeCompare(str(a.field_recall_date))
  return cmp !== 0 ? cmp : recallNumber(b).localeCompare(recallNumber(a))
}

export async function listRecalls(opts: { year?: number; state?: string; classification?: string; active_only?: boolean; limit?: number }): Promise<string> {
  const year = opts.year
  if (year !== undefined && (!Number.isInteger(year) || year < 1900 || year > 2100)) throw new FsisError("year must be an integer between 1900 and 2100")
  const stateRaw = (opts.state ?? "").trim()
  const classRaw = (opts.classification ?? "").trim()
  if (stateRaw.length > 40) throw new FsisError("state must be 40 characters or fewer")
  if (classRaw.length > 40) throw new FsisError("classification must be 40 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new FsisError("limit must be an integer between 1 and 100")
  const state = stateRaw.toLowerCase()
  const cls = classRaw.toLowerCase()
  const all = await loadRecalls()
  const matched = all
    .filter((r) => {
      if (year !== undefined && recallYear(r) !== String(year)) return false
      if (state && !listOf(r.field_states).some((s) => s.toLowerCase().includes(state))) return false
      if (cls && !matchesWord(classification(r).toLowerCase(), cls)) return false
      if (opts.active_only && !isActive(r)) return false
      return true
    })
    .sort(byNewest)
  const filters = [
    year !== undefined ? `year ${year}` : "",
    stateRaw ? `state "${stateRaw}"` : "",
    classRaw ? `classification "${classRaw}"` : "",
    opts.active_only ? "active only" : "",
  ].filter(Boolean)
  if (!matched.length) {
    return `No FSIS recalls match ${filters.join(", ") || "the filters"}. ${all.length} recalls are in the full list.`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `FSIS recalls — ${matched.length} match${matched.length === 1 ? "" : "es"} of ${all.length}${filters.length ? ` (${filters.join(", ")})` : ""}${matched.length > shown.length ? `, showing ${shown.length}` : ""}`,
    "",
    ...shown.map(summaryLine),
    "",
    "Call get_recall with a recall number for full details.",
  ]
  return cap(lines.join("\n"))
}

export async function searchRecalls(opts: { query: string; limit?: number }): Promise<string> {
  const queryRaw = (opts.query ?? "").trim()
  if (!queryRaw) throw new FsisError("query must not be empty")
  if (queryRaw.length > 100) throw new FsisError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new FsisError("limit must be an integer between 1 and 100")
  const q = queryRaw.toLowerCase()
  const all = await loadRecalls()
  const matched = all
    .filter((r) => {
      const hay = [
        str(r.field_title),
        str(r.field_summary),
        listOf(r.field_recall_reason).join(" "),
        listOf(r.field_establishment).join(" "),
        listOf(r.field_product_items).join(" "),
        listOf(r.field_states).join(" "),
        recallNumber(r),
        classification(r),
      ]
        .join(" ")
        .toLowerCase()
      return hay.includes(q)
    })
    .sort(byNewest)
  if (!matched.length) {
    return `No FSIS recalls mention "${queryRaw}". Try a shorter word or call list_recalls to browse recent recalls.`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `FSIS recalls matching "${queryRaw}" — ${matched.length} of ${all.length}${matched.length > shown.length ? `, showing ${shown.length}` : ""}`,
    "",
    ...shown.map(summaryLine),
    "",
    "Call get_recall with a recall number for full details.",
  ]
  return cap(lines.join("\n"))
}

export async function getRecall(opts: { recall_number: string }): Promise<string> {
  const raw = (opts.recall_number ?? "").trim()
  if (!raw) throw new FsisError("recall_number must not be empty")
  if (raw.length > 60 || !/^[A-Za-z0-9-]+$/.test(raw)) throw new FsisError("recall_number must be 1-60 letters, digits or hyphens")
  const wanted = raw.toUpperCase()
  const all = await loadRecalls()
  const r = all.find((x) => recallNumber(x).toUpperCase() === wanted || str(x.field_recall_number).toUpperCase() === wanted)
  if (!r) throw new FsisError(`unknown FSIS recall number "${raw}"; use list_recalls or search_recalls to find recall numbers`)
  const est = listOf(r.field_establishment)
  const states = listOf(r.field_states)
  const distro = listOf(r.field_distro_list)
  const reasons = listOf(r.field_recall_reason)
  const products = listOf(r.field_product_items)
  const lines = [`# ${str(r.field_title) || recallNumber(r)}`]
  lines.push(`Recall number: ${recallNumber(r)}`)
  if (str(r.field_recall_number) && str(r.field_recall_number) !== recallNumber(r)) lines.push(`Internal number: ${str(r.field_recall_number)}`)
  lines.push(`Date: ${recallDate(r)} · Year: ${recallYear(r) || "n/a"}`)
  lines.push(`Status: ${isActive(r) ? "active" : "not active"}${str(r.field_archive_recall).toLowerCase() === "true" ? " (archived)" : ""}`)
  lines.push(`Classification: ${str(r.field_recall_classification) || "n/a"}`)
  if (str(r.field_risk_level)) lines.push(`Risk level: ${str(r.field_risk_level)}`)
  if (str(r.field_recall_type)) lines.push(`Type: ${str(r.field_recall_type)}`)
  if (est.length) lines.push(`Establishment: ${est.join("; ")}`)
  if (states.length) lines.push(`States: ${states.join(", ")}`)
  if (distro.length) lines.push(`Distribution: ${distro.join("; ")}`)
  if (reasons.length) lines.push(`Reason: ${reasons.join(", ")}`)
  const summary = htmlToText(str(r.field_summary))
  if (summary) lines.push("", "Summary:", summary.slice(0, 5000))
  if (products.length) {
    lines.push("", "Products:")
    for (const p of products.slice(0, 12)) lines.push(`- ${htmlToText(p)}`)
    if (products.length > 12) lines.push(`… ${products.length - 12} more product items not shown.`)
  }
  if (str(r.field_qty_recovered)) lines.push("", `Quantity recovered: ${str(r.field_qty_recovered)}`)
  lines.push(`Related to outbreak: ${str(r.field_related_to_outbreak) || "n/a"}`)
  if (str(r.field_last_modified_date)) lines.push(`Last modified: ${str(r.field_last_modified_date)}`)
  if (str(r.field_recall_url)) lines.push(`Source: ${str(r.field_recall_url)}`)
  return cap(lines.join("\n"))
}
