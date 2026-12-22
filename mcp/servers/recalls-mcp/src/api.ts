/**
 * US consumer product recalls — Consumer Product Safety Commission (CPSC), keyless.
 *
 * Source: https://www.saferproducts.gov/RestWebServices/Recall?format=json
 *   Query params used: RecallDateStart, RecallDateEnd, RecallNumber (YYYY-MM-DD dates).
 *   The API returns every recall in the date range in one JSON array (no paging),
 *   newest first, so this server limits the range and pages the output locally.
 */
const API = "https://www.saferproducts.gov/RestWebServices/Recall"
const UA = "awesome-servers-mcp/1.0 (recalls-mcp)"
const MAX_TEXT = 18000
const MAX_RANGE_DAYS = 366

export class RecallsError extends Error {}

interface Named {
  Name?: string
}

interface Product {
  Name?: string
  Description?: string
  Model?: string
  Type?: string
  NumberOfUnits?: string
}

interface Recall {
  RecallNumber?: string
  RecallDate?: string
  LastPublishDate?: string
  Title?: string
  URL?: string
  ConsumerContact?: string
  Description?: string
  Products?: Product[]
  Hazards?: Named[]
  Remedies?: Named[]
  RemedyOptions?: Array<{ Option?: string }>
  Injuries?: Named[]
  Manufacturers?: Named[]
  Retailers?: Named[]
  Importers?: Named[]
  Distributors?: Named[]
  SoldAtLabel?: string | null
  Images?: Array<{ URL?: string; Caption?: string }>
  Inconjunctions?: Array<{ URL?: string }>
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function pad2(n: number): string {
  return String(n).padStart(2, "0")
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10)
}

function parseDate(date: string, label = "date"): string {
  const value = date.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new RecallsError(`${label} must be YYYY-MM-DD`)
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new RecallsError(`${label} is not a real calendar day`)
  }
  return value
}

function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
}

function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d) + days * 86400000)
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`
}

function resolveRange(startDate?: string, endDate?: string, defaultDays = 30): { start: string; end: string } {
  const end = endDate ? parseDate(endDate, "end_date") : todayUtc()
  const start = startDate ? parseDate(startDate, "start_date") : shiftDate(end, -defaultDays)
  if (start > end) throw new RecallsError("start_date must not be after end_date")
  if (dayNumber(end) - dayNumber(start) > MAX_RANGE_DAYS) {
    throw new RecallsError(`date range must be ${MAX_RANGE_DAYS} days or fewer; CPSC returns every recall in the range at once`)
  }
  return { start, end }
}

async function request(params: Record<string, string>): Promise<Recall[]> {
  const url = new URL(API)
  url.searchParams.set("format", "json")
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const key = url.toString()
  const hit = cache.get(key)
  if (hit !== undefined) return hit as Recall[]
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) throw new RecallsError(`CPSC responded HTTP ${res.status}`)
    const raw = await res.text()
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      throw new RecallsError("CPSC returned invalid JSON")
    }
    if (!Array.isArray(data)) throw new RecallsError("CPSC returned an unexpected reply")
    cache.set(key, data)
    return data as Recall[]
  } catch (e) {
    if (e instanceof RecallsError) throw e
    if ((e as Error).name === "AbortError") throw new RecallsError("CPSC request timed out")
    throw new RecallsError(`CPSC request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; narrow the dates, lower the limit, or read one recall with get_recall]`
}

const dayOf = (r: Recall): string => String(r.RecallDate ?? "").slice(0, 10)
const titled = (r: Recall): string => String(r.Title ?? "Untitled recall").replace(/\s+/g, " ").trim()

function names(arr: Named[] | undefined): string[] {
  if (!Array.isArray(arr)) return []
  return arr.map((item) => (item && typeof item.Name === "string" ? item.Name.trim() : "")).filter(Boolean)
}

function haystack(r: Recall): string {
  const parts: string[] = [r.Title ?? "", r.Description ?? ""]
  for (const p of r.Products ?? []) parts.push(p?.Name ?? "", p?.Type ?? "", p?.Model ?? "", p?.Description ?? "")
  parts.push(...names(r.Hazards), ...names(r.Remedies), ...names(r.Injuries))
  return parts.join(" ").toLowerCase()
}

function recallLine(r: Recall): string {
  return `${r.RecallNumber ?? "?"} — ${dayOf(r) || "date unknown"} — ${titled(r)}`
}

export async function listRecalls(opts: { start_date?: string; end_date?: string; limit?: number }): Promise<string> {
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new RecallsError("limit must be an integer between 1 and 50")
  const { start, end } = resolveRange(opts.start_date, opts.end_date, 30)
  const rows = await request({ RecallDateStart: start, RecallDateEnd: end })
  if (!rows.length) return `No CPSC recalls published from ${start} to ${end}.`
  const shown = rows.slice(0, limit)
  const lines = [
    `CPSC recalls — ${start} to ${end} — ${rows.length} recall${rows.length === 1 ? "" : "s"}${rows.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const r of shown) lines.push(recallLine(r))
  lines.push("", "Call get_recall with a recall number for hazards, remedies, products and contact details.")
  return cap(lines.join("\n"))
}

export async function searchRecalls(opts: { query: string; start_date?: string; end_date?: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").trim()
  if (!query) throw new RecallsError("query must not be empty")
  if (query.length > 100) throw new RecallsError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new RecallsError("limit must be an integer between 1 and 50")
  const { start, end } = resolveRange(opts.start_date, opts.end_date, 365)
  const rows = await request({ RecallDateStart: start, RecallDateEnd: end })
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matched = rows.filter((r) => {
    const hay = haystack(r)
    return tokens.every((t) => hay.includes(t))
  })
  if (!matched.length) return `No CPSC recalls matching "${query}" from ${start} to ${end} (${rows.length} recalls checked).`
  const shown = matched.slice(0, limit)
  const lines = [
    `CPSC recalls matching "${query}" — ${start} to ${end} — ${matched.length} match${matched.length === 1 ? "" : "es"}${matched.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const r of shown) lines.push(recallLine(r))
  lines.push("", "Call get_recall with a recall number for full details.")
  return cap(lines.join("\n"))
}

export async function getRecall(opts: { recall_number: string }): Promise<string> {
  const number = (opts.recall_number ?? "").trim()
  if (!/^[A-Za-z0-9-]{2,20}$/.test(number)) throw new RecallsError("recall_number must be 2 to 20 letters, digits or dashes")
  const rows = await request({ RecallNumber: number })
  const r = rows.find((x) => String(x.RecallNumber ?? "").toLowerCase() === number.toLowerCase()) ?? rows[0]
  if (!r) throw new RecallsError(`recall "${number}" not found in the CPSC database`)
  const lines: string[] = [`# ${r.RecallNumber ?? number} — ${titled(r)}`, ""]
  const date = dayOf(r)
  const published = String(r.LastPublishDate ?? "").slice(0, 10)
  lines.push(`Recall date: ${date || "unknown"}${published && published !== date ? ` · last published: ${published}` : ""}`)
  if (r.URL) lines.push(`URL: ${r.URL}`)
  if (r.Description) lines.push("", `Description: ${r.Description.replace(/\s+/g, " ").trim()}`)

  const products = Array.isArray(r.Products) ? r.Products : []
  if (products.length) {
    lines.push("", `Products (${products.length}):`)
    for (const p of products) {
      const bits = [p.Name?.trim(), p.Type?.trim(), p.Model?.trim() ? `model ${p.Model.trim()}` : "", p.NumberOfUnits?.trim() ? `units: ${p.NumberOfUnits.trim()}` : ""]
        .filter(Boolean)
      lines.push(`- ${bits.join(" — ") || "unnamed product"}`)
      if (p.Description?.trim()) lines.push(`  ${p.Description.replace(/\s+/g, " ").trim()}`)
    }
  }

  const hazards = names(r.Hazards)
  if (hazards.length) lines.push("", "Hazards:", ...hazards.map((item) => `- ${item.replace(/\s+/g, " ").trim()}`))
  const injuries = names(r.Injuries)
  if (injuries.length) lines.push("", "Injuries:", ...injuries.map((item) => `- ${item.replace(/\s+/g, " ").trim()}`))
  // Remedy text is in Remedies[].Name; RemedyOptions[].Option lists the type (Refund, Replace, Repair).
  const remedyText = names(r.Remedies)
  const remedyTypes = (r.RemedyOptions ?? []).map((o) => (o && typeof o.Option === "string" ? o.Option.trim() : "")).filter(Boolean)
  if (remedyText.length || remedyTypes.length) {
    lines.push("", "Remedies:")
    for (const item of remedyText) lines.push(`- ${item.replace(/\s+/g, " ").trim()}`)
    if (remedyTypes.length) lines.push(`Remedy types: ${remedyTypes.join(", ")}`)
  }

  const groups: Array<[string, Named[] | undefined]> = [
    ["Manufacturers", r.Manufacturers],
    ["Importers", r.Importers],
    ["Distributors", r.Distributors],
    ["Retailers", r.Retailers],
  ]
  for (const [label, arr] of groups) {
    const items = names(arr)
    if (items.length) lines.push(`${label}: ${items.join("; ")}`)
  }
  if (r.SoldAtLabel?.trim()) lines.push(`Sold at: ${r.SoldAtLabel.trim()}`)
  if (r.ConsumerContact?.trim()) lines.push("", `Consumer contact: ${r.ConsumerContact.replace(/\s+/g, " ").trim()}`)

  const images = Array.isArray(r.Images) ? r.Images : []
  if (images.length) {
    lines.push("", `Images (${images.length}):`)
    for (const img of images) {
      const caption = img?.Caption?.replace(/\s+/g, " ").trim()
      lines.push(`- ${caption ? `${caption} — ` : ""}${img?.URL ?? ""}`)
    }
  }
  const related = (r.Inconjunctions ?? []).map((x) => (x && typeof x.URL === "string" ? x.URL : "")).filter(Boolean)
  if (related.length) lines.push("", "Related notices:", ...related.map((u) => `- ${u}`))
  if (r.URL) lines.push("", `Source: ${r.URL}`)
  return cap(lines.join("\n"))
}
