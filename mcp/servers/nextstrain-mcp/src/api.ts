/**
 * Nextstrain Charon API — pathogen genomic epidemiology datasets.
 * Keyless: no signup, no API key, no environment variables.
 *
 * - GET https://nextstrain.org/charon/getAvailable
 * - GET https://nextstrain.org/charon/getDataset?prefix=<request>
 */
const CHARON = "https://nextstrain.org/charon"
const UA = "awesome-servers-mcp/1.0 (nextstrain-mcp)"
const MAX_TEXT = 18000

export class NextstrainError extends Error {}

interface DatasetInfo {
  request: string
  snapshots?: boolean
  buildUrl?: string | null
}

interface Available {
  datasets: DatasetInfo[]
  narratives: Array<{ request: string }>
}

interface TreeNode {
  name?: string
  node_attrs?: Record<string, unknown>
  children?: TreeNode[]
}

interface Coloring {
  key?: string
  title?: string
}

interface Dataset {
  meta?: {
    title?: string
    updated?: string
    build_url?: string
    description?: string
    maintainers?: Array<{ name?: string }>
    data_provenance?: Array<{ name?: string }>
    colorings?: Coloring[]
  }
  tree?: TreeNode
}

let availableCache: Available | null = null
const datasetCache = new Map<string, Dataset>()
const MAX_DATASET_CACHE = 2

export function resetCache(): void {
  availableCache = null
  datasetCache.clear()
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

async function getJson<T>(path: string, timeoutMs: number): Promise<T> {
  const url = `${CHARON}${path}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "accept-encoding": "gzip", "user-agent": UA },
    })
    if (!res.ok) throw new NextstrainError(`Nextstrain responded HTTP ${res.status}`)
    const raw = await res.text()
    try {
      return JSON.parse(raw) as T
    } catch {
      throw new NextstrainError("Nextstrain returned invalid JSON.")
    }
  } catch (e) {
    if (e instanceof NextstrainError) throw e
    if ((e as Error).name === "AbortError") throw new NextstrainError("Nextstrain request timed out")
    throw new NextstrainError(`Nextstrain request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function getAvailable(): Promise<Available> {
  if (availableCache) return availableCache
  const data = await getJson<Available>("/getAvailable", 30000)
  if (!data || !Array.isArray(data.datasets)) throw new NextstrainError("Nextstrain returned an unexpected availability list.")
  availableCache = data
  return data
}

export function normalizePrefix(raw: string): string {
  let p = (raw ?? "").trim()
  if (!p) throw new NextstrainError("prefix must not be empty")
  p = p.replace(/^\/+/, "").replace(/^nextstrain\//i, "").replace(/\/+$/, "")
  if (!p) throw new NextstrainError("prefix must not be empty")
  if (p.length > 150) throw new NextstrainError("prefix must be 150 characters or fewer")
  if (!/^[A-Za-z0-9._/-]+$/.test(p)) throw new NextstrainError("prefix may only contain letters, digits, '.', '_', '-' and '/'")
  return p
}

async function resolveDataset(prefix: string): Promise<Dataset> {
  const hit = datasetCache.get(prefix)
  if (hit) return hit
  const available = await getAvailable()
  if (!available.datasets.some((d) => d.request === prefix)) {
    throw new NextstrainError(`Unknown dataset prefix "${prefix}". Use list_datasets to find valid prefixes.`)
  }
  const data = await getJson<Dataset>(`/getDataset?prefix=${encodeURIComponent(prefix)}`, 90000)
  if (!data || typeof data !== "object" || !data.tree) throw new NextstrainError("Nextstrain returned a dataset without a tree.")
  if (datasetCache.size >= MAX_DATASET_CACHE) {
    const oldest = datasetCache.keys().next().value
    if (oldest !== undefined) datasetCache.delete(oldest)
  }
  datasetCache.set(prefix, data)
  return data
}

/** Tips are tree nodes without children. Iterative walk avoids recursion limits on deep trees. */
export function collectTips(tree: TreeNode): TreeNode[] {
  const tips: TreeNode[] = []
  const stack: TreeNode[] = [tree]
  while (stack.length) {
    const n = stack.pop() as TreeNode
    if (Array.isArray(n.children) && n.children.length) stack.push(...n.children)
    else tips.push(n)
  }
  return tips
}

/** Node attributes are often {value: ...} objects; some datasets use plain values. */
export function attrVal(v: unknown): string | number | null {
  if (v === null || v === undefined) return null
  if (typeof v === "string" || typeof v === "number") return v
  if (typeof v === "object" && "value" in (v as Record<string, unknown>)) {
    return attrVal((v as Record<string, unknown>).value)
  }
  return null
}

function tipYear(tip: TreeNode): number | null {
  const v = attrVal(tip.node_attrs?.num_date)
  if (typeof v === "number" && Number.isFinite(v)) return v
  return null
}

export function decimalYearToDate(y: number): string {
  const year = Math.floor(y)
  const start = Date.UTC(year, 0, 1)
  const ms = start + (y - year) * (Date.UTC(year + 1, 0, 1) - start)
  return new Date(ms).toISOString().slice(0, 10)
}

function cleanText(s: string | undefined, max: number): string {
  const t = (s ?? "").replace(/\s+/g, " ").trim()
  return t.length > max ? `${t.slice(0, max)}…` : t
}

export async function listDatasets(opts: { query?: string; limit?: number } = {}): Promise<string> {
  const query = (opts.query ?? "").trim().toLowerCase()
  if (query.length > 60) throw new NextstrainError("query must be 60 characters or fewer")
  const limit = opts.limit ?? 50
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new NextstrainError("limit must be an integer between 1 and 200")
  const available = await getAvailable()
  const all = available.datasets.map((d) => d.request).filter((r) => typeof r === "string")
  const matched = query ? all.filter((r) => r.toLowerCase().includes(query)) : all
  if (!matched.length) return `No datasets match "${query}". Try a broader query such as "flu" or "ncov".`
  const shown = matched.slice(0, limit)
  const lines = [
    `Nextstrain datasets${query ? ` matching "${query}"` : ""} — ${matched.length}${query ? ` of ${all.length}` : ""} total${matched.length > shown.length ? `, showing first ${shown.length}` : ""}`,
    "",
  ]
  for (const r of shown) lines.push(`- ${r}`)
  lines.push("", "Use get_dataset with a prefix for metadata, or list_tips for tip records.")
  return cap(lines.join("\n"))
}

export async function getDataset(opts: { prefix: string }): Promise<string> {
  const prefix = normalizePrefix(opts.prefix)
  const data = await resolveDataset(prefix)
  const meta = data.meta ?? {}
  const tips = collectTips(data.tree as TreeNode)
  const years = tips.map(tipYear).filter((y): y is number => y !== null)
  const lines = [`# ${meta.title || "(untitled)"} — ${prefix}`, ""]
  if (meta.updated) lines.push(`Updated: ${meta.updated}`)
  if (meta.build_url) lines.push(`Build URL: ${meta.build_url}`)
  const maintainers = (meta.maintainers ?? []).map((m) => m?.name).filter((n): n is string => !!n)
  if (maintainers.length) lines.push(`Maintainers: ${maintainers.join(", ")}`)
  const provenance = (meta.data_provenance ?? []).map((m) => m?.name).filter((n): n is string => !!n)
  if (provenance.length) lines.push(`Data provenance: ${provenance.join(", ")}`)
  const desc = cleanText(meta.description, 300)
  if (desc) lines.push(`Description: ${desc}`)
  lines.push(`Tips: ${tips.length}`)
  if (years.length) {
    lines.push(`Date range: ${decimalYearToDate(Math.min(...years))} to ${decimalYearToDate(Math.max(...years))}`)
  } else {
    lines.push("Date range: n/a (no num_date attributes)")
  }
  const colorings = (meta.colorings ?? []).filter((c) => c && c.key)
  if (colorings.length) {
    const items = colorings.slice(0, 12).map((c) => (c.title && c.title !== c.key ? `${c.key} (${c.title})` : `${c.key}`))
    const more = colorings.length > items.length ? `, … +${colorings.length - items.length} more` : ""
    lines.push(`Colorings (${colorings.length}): ${items.join(", ")}${more}`)
  } else {
    lines.push("Colorings: none listed")
  }
  lines.push("", "Use list_tips with a coloring key to list or filter tips.")
  return cap(lines.join("\n"))
}

export async function listTips(opts: {
  prefix: string
  color_by?: string
  value?: string
  year_from?: number
  year_to?: number
  limit?: number
  offset?: number
}): Promise<string> {
  const prefix = normalizePrefix(opts.prefix)
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new NextstrainError("limit must be an integer between 1 and 200")
  const offset = opts.offset ?? 0
  if (!Number.isInteger(offset) || offset < 0) throw new NextstrainError("offset must be an integer of 0 or more")
  const value = opts.value?.trim()
  if (value && value.length > 100) throw new NextstrainError("value must be 100 characters or fewer")
  if (value && !opts.color_by) throw new NextstrainError("color_by is required when value is set")
  for (const [label, y] of [["year_from", opts.year_from], ["year_to", opts.year_to]] as Array<[string, number | undefined]>) {
    if (y !== undefined && (!Number.isFinite(y) || y < 1800 || y > 2200)) {
      throw new NextstrainError(`${label} must be a year between 1800 and 2200 (decimal years like 2024.5 are allowed)`)
    }
  }
  if (opts.year_from !== undefined && opts.year_to !== undefined && opts.year_from > opts.year_to) {
    throw new NextstrainError("year_from must not be greater than year_to")
  }

  const data = await resolveDataset(prefix)
  const meta = data.meta ?? {}
  const colorings = (meta.colorings ?? []).filter((c) => c && c.key)
  const keys = colorings.map((c) => c.key as string)
  let colorKey: string | null = null
  if (opts.color_by) {
    colorKey = opts.color_by.trim()
    if (!keys.includes(colorKey)) {
      const shown = keys.slice(0, 30).join(", ")
      const more = keys.length > 30 ? `, … (${keys.length} total)` : ""
      throw new NextstrainError(`Unknown color_by "${colorKey}". Available colorings: ${shown || "none"}${more}`)
    }
  }

  const allTips = collectTips(data.tree as TreeNode)
  const filters: string[] = []
  let matched = allTips.filter((tip) => {
    if (colorKey && value) {
      const v = attrVal(tip.node_attrs?.[colorKey])
      if (v === null || String(v).toLowerCase() !== value.toLowerCase()) return false
    }
    if (opts.year_from !== undefined || opts.year_to !== undefined) {
      const y = tipYear(tip)
      if (y === null) return false
      if (opts.year_from !== undefined && y < opts.year_from) return false
      if (opts.year_to !== undefined && y > opts.year_to) return false
    }
    return true
  })
  if (colorKey && value) filters.push(`${colorKey}=${value}`)
  if (opts.year_from !== undefined && opts.year_to !== undefined) filters.push(`year_from=${opts.year_from}, year_to=${opts.year_to}`)
  else if (opts.year_from !== undefined) filters.push(`year_from=${opts.year_from}`)
  else if (opts.year_to !== undefined) filters.push(`year_to=${opts.year_to}`)

  matched = matched
    .map((tip) => ({ tip, year: tipYear(tip), name: String(tip.name ?? "") }))
    .sort((a, b) => {
      const ya = a.year ?? Number.POSITIVE_INFINITY
      const yb = b.year ?? Number.POSITIVE_INFINITY
      return ya - yb || a.name.localeCompare(b.name)
    })
    .map((x) => x.tip)

  const filterText = filters.length ? ` (${filters.join("; ")})` : ""
  if (!matched.length) {
    return `No tips matched the filters${filterText} for ${prefix} (0 of ${allTips.length} total).`
  }
  if (offset >= matched.length) {
    return `No tips at offset ${offset} — only ${matched.length} matched${filterText} for ${prefix}.`
  }
  const shown = matched.slice(offset, offset + limit)
  const lines = [
    `Tips for ${prefix} — ${matched.length} matched of ${allTips.length} total${filterText}, showing ${offset + 1}-${offset + shown.length}`,
    "",
  ]
  for (const tip of shown) {
    const name = String(tip.name ?? "(unnamed)")
    const y = tipYear(tip)
    let line = `- ${name}`
    if (y !== null) line += ` — ${decimalYearToDate(y)}`
    if (colorKey) {
      const v = attrVal(tip.node_attrs?.[colorKey])
      line += ` — ${colorKey}: ${v === null || v === "" ? "(missing)" : String(v)}`
    }
    lines.push(line)
  }
  lines.push("", "Dates are converted from decimal-year num_date values. Source: Nextstrain, https://nextstrain.org")
  return cap(lines.join("\n"))
}
