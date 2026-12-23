/**
 * BioGRID REST API — curated protein and genetic interactions.
 * https://webservice.thebiogrid.org/
 *
 * Needs a free BioGRID access key in BIOGRID_API_KEY. Responses:
 *  - /interactions/  JSON object keyed by interaction id (fields BIOGRID_INTERACTION_ID, OFFICIAL_SYMBOL_A/B, ...)
 *  - /organisms/     JSON object mapping taxonomy id -> organism name
 *  - /version        JSON version object
 */
const UA = "awesome-servers-mcp/1.0 (biogrid-mcp)"
const BASE = "https://webservice.thebiogrid.org"
const MAX_TEXT = 18000

export class BiogridError extends Error {}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function text(v: unknown): string | undefined {
  if (typeof v === "string") {
    const s = v.trim()
    return s === "" ? undefined : s
  }
  if (typeof v === "number" && Number.isFinite(v)) return String(v)
  return undefined
}

function squash(s: string): string {
  return s.replace(/\s+/g, " ").trim()
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

export function getKey(): string {
  const k = process.env.BIOGRID_API_KEY?.trim()
  if (!k) throw new BiogridError("BIOGRID_API_KEY is not set. Register a free BioGRID access key at https://webservice.thebiogrid.org/")
  return k
}

async function request(path: string, params: Record<string, string>): Promise<unknown> {
  const key = getKey()
  const qs = new URLSearchParams({ accesskey: key, format: "json", ...params })
  const url = `${BASE}${path}?${qs.toString()}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new BiogridError(`BioGRID request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  const body = await res.text()
  if (!res.ok) {
    let detail = body.trim()
    try {
      const j: unknown = JSON.parse(body)
      if (isRecord(j)) detail = text(j.ERROR ?? j.error ?? j.MESSAGE ?? j.message ?? j.STATUS) ?? detail
    } catch {
      // Keep the raw response text when it is not JSON.
    }
    detail = squash(detail.replace(/<[^>]+>/g, " ")).slice(0, 240)
    throw new BiogridError(`BioGRID responded HTTP ${res.status}${detail ? `: ${detail}` : ""}`)
  }
  if (body.trim() === "") return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    throw new BiogridError("BioGRID returned invalid JSON")
  }
  if (isRecord(parsed)) {
    const status = text(parsed.STATUS ?? parsed.status)
    const err = text(parsed.ERROR ?? parsed.error ?? parsed.MESSAGE ?? parsed.message)
    if (err || status?.toUpperCase() === "ERROR") throw new BiogridError(`BioGRID error: ${err ?? "request rejected"}`)
  }
  return parsed
}

export interface InteractionQuery {
  gene: string
  organism?: string
  limit?: number
}

export async function searchInteractions(q: InteractionQuery): Promise<string> {
  const gene = q.gene.trim()
  if (!/^[A-Za-z0-9_.*-]{1,40}(\|[A-Za-z0-9_.*-]{1,40}){0,9}$/.test(gene)) {
    throw new BiogridError("gene must be one gene symbol or up to 10 pipe-separated symbols (letters, digits, . _ - *)")
  }
  const organism = (q.organism ?? "9606").trim()
  if (!/^\d+(\|\d+)*$/.test(organism) && organism !== "All") {
    throw new BiogridError('organism must be "All" or one or more pipe-separated NCBI taxonomy IDs, e.g. 9606 for human')
  }
  const limit = q.limit ?? 25
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new BiogridError("limit must be an integer from 1 to 200")

  const params: Record<string, string> = {
    geneList: gene,
    searchNames: "true",
    includeInteractors: "true",
    max: String(limit),
    start: "0",
  }
  if (organism !== "All") params.taxId = organism

  const payload = await request("/interactions/", params)
  const entries: [string, unknown][] = Array.isArray(payload)
    ? payload.map((v, i) => [String(i), v])
    : isRecord(payload)
      ? Object.entries(payload)
      : []
  const records = entries.filter(([, v]) => isRecord(v))
  const shown = records.slice(0, limit)
  const count = shown.length === records.length ? `${shown.length} interaction(s)` : `${shown.length} of ${records.length} interaction(s)`
  const head = `BioGRID — ${count} for ${gene}${organism === "All" ? " (all organisms)" : ` (taxId ${organism})`}`
  if (shown.length === 0) return `${head}: no interactions found.`

  const lines = shown.map(([id, value]) => {
    const r = value as Record<string, unknown>
    const interId = text(r.BIOGRID_INTERACTION_ID) ?? id
    const a = text(r.OFFICIAL_SYMBOL_A) ?? text(r.SYSTEMATIC_NAME_A) ?? "?"
    const b = text(r.OFFICIAL_SYMBOL_B) ?? text(r.SYSTEMATIC_NAME_B) ?? "?"
    const sys = text(r.EXPERIMENTAL_SYSTEM)
    const sysType = text(r.EXPERIMENTAL_SYSTEM_TYPE)
    const system = sysType || sys ? ` [${[sysType, sys].filter(Boolean).join(" — ")}]` : ""
    const orgA = text(r.ORGANISM_A)
    const orgB = text(r.ORGANISM_B)
    const tax = orgA ? `taxId ${orgA}${orgB && orgB !== orgA ? `/${orgB}` : ""}` : ""
    const pmid = text(r.PUBMED_ID)
    const throughput = text(r.THROUGHPUT)
    const qualifications = text(r.QUALIFICATIONS)
    const extra = [tax, pmid ? `PMID ${pmid}` : "", throughput ?? "", qualifications && qualifications !== "-" ? qualifications : ""]
      .filter(Boolean)
      .join("; ")
    return `- ${interId}: ${a} – ${b}${system}${extra ? `; ${extra}` : ""}`
  })
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function listOrganisms(query?: string, limit = 100): Promise<string> {
  const payload = await request("/organisms/", {})
  const entries: [string, string][] = []
  if (isRecord(payload)) {
    for (const [id, value] of Object.entries(payload)) {
      const name = text(value)
      if (name) entries.push([id, name])
    }
  } else if (Array.isArray(payload)) {
    for (const item of payload) {
      if (!isRecord(item)) continue
      const id = text(item.ORGANISM_ID ?? item.organismId ?? item.id ?? item.TAXONOMY_ID ?? item.taxonomyId)
      const name = text(item.ORGANISM ?? item.OFFICIAL_NAME ?? item.name ?? item.organism)
      if (id && name) entries.push([id, name])
    }
  }
  if (entries.length === 0) throw new BiogridError("BioGRID returned no organisms")
  entries.sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))

  const q = query?.trim()
  const ql = q?.toLowerCase()
  const hits = ql ? entries.filter(([id, name]) => name.toLowerCase().includes(ql) || id === ql) : entries
  if (hits.length === 0) throw new BiogridError(`No BioGRID organisms match "${q}"`)
  const shown = hits.slice(0, limit)
  const lines = shown.map(([id, name]) => `- ${id}: ${name}`)
  const head = `BioGRID — supported organisms (showing ${shown.length} of ${hits.length}${q ? ` matching "${q}"` : ""})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function apiVersion(): Promise<string> {
  const payload = await request("/version", {})
  if (typeof payload === "string") return `BioGRID REST — ${payload}`
  if (isRecord(payload)) {
    const entries = Object.entries(payload).filter(([, v]) => typeof v === "string" || typeof v === "number")
    if (entries.length === 1) return `BioGRID REST — ${entries[0][0]}: ${entries[0][1]}`
    return `BioGRID REST — ${JSON.stringify(payload)}`
  }
  throw new BiogridError("BioGRID returned an unexpected version response")
}
