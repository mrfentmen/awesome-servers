/**
 * Taiwan Government Open Data Platform (data.gov.tw) API v2.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Base: https://data.gov.tw/api/v2/rest
 *  - Search: /dataset/metadata/list?page_limit=&page_num=&key=&agency=&sort=
 *  - Detail: /dataset/{id}
 */
const UA = "awesome-servers-mcp/1.0 (data-gov-tw-mcp)"
const BASE = "https://data.gov.tw/api/v2/rest"
const MAX_TEXT = 18000

export class DataGovTwError extends Error {}

async function getResult(path: string): Promise<Record<string, unknown>> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new DataGovTwError(`data.gov.tw request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new DataGovTwError(`data.gov.tw responded HTTP ${res.status}`)
  const body = await res.text()
  let data: unknown
  try {
    data = JSON.parse(body)
  } catch {
    throw new DataGovTwError("data.gov.tw returned invalid JSON")
  }
  if (typeof data !== "object" || data === null) throw new DataGovTwError("data.gov.tw returned an unexpected response")
  const d = data as { success?: unknown; help?: unknown; result?: unknown }
  if (d.success !== true) {
    const help = typeof d.help === "string" ? d.help : ""
    throw new DataGovTwError(`data.gov.tw request was not successful${help ? `: ${help}` : ""}`)
  }
  if (typeof d.result !== "object" || d.result === null) throw new DataGovTwError("data.gov.tw returned an unexpected response")
  return d.result as Record<string, unknown>
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""
}

function textOf(v: unknown): string {
  if (typeof v === "string" || typeof v === "number") return str(v)
  if (Array.isArray(v)) return v.map(textOf).filter(Boolean).join(" / ")
  if (typeof v === "object" && v !== null) {
    const o = v as Record<string, unknown>
    return str(o.name) || str(o.title) || str(o.label) || ""
  }
  return ""
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function squash(s: string): string {
  return s.replace(/\s+/g, " ").trim()
}

export interface DatasetSummary {
  id: string
  title: string
  agency: string
  category: string
  description: string
  updated: string
}

export function parseSearchResult(result: Record<string, unknown>): { count: number; items: DatasetSummary[] } {
  if (!Array.isArray(result.search_result)) throw new DataGovTwError("data.gov.tw search returned an unexpected response")
  const count = typeof result.search_count === "number" ? result.search_count : result.search_result.length
  const items: DatasetSummary[] = []
  for (const raw of result.search_result) {
    if (typeof raw !== "object" || raw === null) continue
    const o = raw as Record<string, unknown>
    const id = str(o.nid) || str(o.datasetId)
    const title = str(o.title)
    if (!id || !title) continue
    const changed = o.changed
    const updated =
      typeof changed === "object" && changed !== null ? str((changed as Record<string, unknown>).date).slice(0, 10) : ""
    items.push({
      id,
      title,
      agency: str(o.agency_name) || str(o.agency_name_en),
      category: textOf(o.category_name),
      description: squash(str(o.content)).slice(0, 160),
      updated,
    })
  }
  return { count, items }
}

export interface DatasetResource {
  format: string
  description: string
  url: string
  rows: number | null
  fields: string[]
  oasUrl: string
}

export interface DatasetDetail {
  id: string
  identifier: string
  title: string
  description: string
  type: string
  license: string
  cost: string
  provider: string
  category: string
  updateFrequency: string
  published: string
  modified: string
  keywords: string
  apiDocUrl: string
  relatedUrl: string
  resources: DatasetResource[]
}

export function parseDetail(result: Record<string, unknown>): DatasetDetail {
  const id = str(result.datasetId) || str(result.nid)
  const title = str(result.title)
  if (!id || !title) throw new DataGovTwError("data.gov.tw detail returned an unexpected response")
  const resources: DatasetResource[] = []
  if (Array.isArray(result.distribution)) {
    for (const raw of result.distribution) {
      if (typeof raw !== "object" || raw === null) continue
      const d = raw as Record<string, unknown>
      const fields: string[] = []
      if (Array.isArray(d.resourceField)) {
        for (const f of d.resourceField) {
          const name = textOf(f)
          if (name) fields.push(name)
        }
      }
      resources.push({
        format: str(d.resourceFormat),
        description: squash(str(d.resourceDescription)),
        url: str(d.resourceDownloadUrl),
        rows: typeof d.resourceAmount === "number" ? d.resourceAmount : null,
        fields,
        oasUrl: str(d.resourceOasUrl),
      })
    }
  }
  return {
    id,
    identifier: str(result.identifier),
    title,
    description: squash(str(result.description)),
    type: textOf(result.type),
    license: textOf(result.license),
    cost: textOf(result.cost),
    provider: textOf(result.dataProvider),
    category: [textOf(result.categoryService), textOf(result.categoryDataset)].filter(Boolean).join(" / "),
    updateFrequency: textOf(result.updateFrequency),
    published: str(result.publishedDate).slice(0, 10),
    modified: str(result.modifiedDate).slice(0, 10),
    keywords: textOf(result.keyword),
    apiDocUrl: str(result.apiDocUrl),
    relatedUrl: textOf(result.relatedUrl),
    resources,
  }
}

export async function searchDatasets(query: string, page = 1, limit = 10): Promise<string> {
  const q = query.trim()
  if (q.length < 1 || q.length > 100) throw new DataGovTwError("query must be 1 to 100 characters")
  if (!Number.isInteger(page) || page < 1 || page > 1000) throw new DataGovTwError("page must be an integer from 1 to 1000")
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new DataGovTwError("limit must be an integer from 1 to 50")
  const result = await getResult(
    `/dataset/metadata/list?page_limit=${limit}&page_num=${page}&key=${encodeURIComponent(q)}&agency=&sort=`
  )
  const { count, items } = parseSearchResult(result)
  if (items.length === 0) return `data.gov.tw — datasets matching "${q}" (page ${page}, 0 results)\nNo datasets found.`
  const lines = items.map(
    (d) =>
      `- ${d.id}: ${d.title} — ${d.agency || "agency n/a"}${d.category ? ` [${d.category}]` : ""}${d.updated ? ` — updated ${d.updated}` : ""}`
  )
  return limitText(`data.gov.tw — datasets matching "${q}" (page ${page}, showing ${items.length} of ${count})\n${lines.join("\n")}`)
}

export async function getDataset(datasetId: string): Promise<string> {
  const id = datasetId.trim()
  if (!/^\d{1,9}$/.test(id)) throw new DataGovTwError("dataset_id must be a numeric data.gov.tw dataset id such as 179624")
  const detail = parseDetail(await getResult(`/dataset/${id}`))
  const lines = [
    `data.gov.tw — ${detail.title} (id ${detail.id})`,
    detail.identifier ? `Identifier: ${detail.identifier}` : "",
    detail.provider ? `Provider: ${detail.provider}` : "",
    detail.category ? `Category: ${detail.category}` : "",
    detail.type ? `Type: ${detail.type}` : "",
    detail.license ? `License: ${detail.license}` : "",
    detail.cost ? `Cost: ${detail.cost}` : "",
    detail.updateFrequency ? `Update frequency: ${detail.updateFrequency}` : "",
    detail.modified || detail.published
      ? `Dates: modified ${detail.modified || "?"}${detail.published ? `, published ${detail.published}` : ""}`
      : "",
    detail.keywords ? `Keywords: ${detail.keywords}` : "",
    detail.apiDocUrl ? `API doc: ${detail.apiDocUrl}` : "",
    detail.relatedUrl ? `Related: ${detail.relatedUrl}` : "",
    `Description: ${detail.description.slice(0, 800) || "n/a"}`,
    `Resources (${detail.resources.length}):`,
  ].filter(Boolean)
  detail.resources.forEach((r, i) => {
    const size = r.rows !== null ? ` (${r.rows} rows)` : ""
    lines.push(`- [${i + 1}] ${r.format || "file"}${size}: ${r.url || "no download URL"}${r.description ? ` — ${r.description}` : ""}`)
    if (r.fields.length > 0) {
      const shown = r.fields.slice(0, 20)
      lines.push(`  Fields: ${shown.join(", ")}${r.fields.length > shown.length ? `, … (${r.fields.length} total)` : ""}`)
    }
    if (r.oasUrl) lines.push(`  OAS: ${r.oasUrl}`)
  })
  if (detail.resources.length === 0) lines[lines.length - 1] = "Resources: none listed"
  return limitText(lines.join("\n"))
}
