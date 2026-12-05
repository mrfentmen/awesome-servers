const BASE = "https://www.pcgamingwiki.com/w/api.php"

const H = {
  "User-Agent": "mrfentmen-pcgamingwiki-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  "Accept": "application/json",
}

export class PcgwError extends Error {}

async function api(params: Record<string, string>): Promise<any> {
  const url = new URL(BASE)
  url.searchParams.set("format", "json")
  url.searchParams.set("formatversion", "2")
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  let response: Response
  try {
    response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
  } catch (error) {
    throw new PcgwError(`PCGamingWiki unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!response.ok) throw new PcgwError(`PCGamingWiki error ${response.status}`)
  const data = await response.json()
  if (data?.error) throw new PcgwError(`PCGamingWiki: ${data.error.info ?? data.error.code ?? "unknown error"}`)
  return data
}

function strip(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

export function pageTitle(title: string): string {
  return title.trim().replace(/\s+/g, "_")
}

export interface SearchHit {
  title: string
  words: number
  updated: string
  snippet: string
}

export async function searchGames(query: string, limit: number): Promise<SearchHit[]> {
  const data = await api({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: String(limit),
    srprop: "snippet|wordcount|timestamp",
    srnamespace: "0",
  })
  const hits = data?.query?.search ?? []
  return hits.map((hit: any) => ({
    title: hit.title,
    words: hit.wordcount ?? 0,
    updated: hit.timestamp ?? "",
    snippet: strip(hit.snippet ?? ""),
  }))
}

export interface Section {
  index: string
  level: number
  line: string
  anchor: string
}

export async function sections(title: string): Promise<Section[]> {
  const data = await api({ action: "parse", page: pageTitle(title), prop: "sections" })
  const raw = data?.parse?.sections ?? []
  return raw.map((section: any) => ({
    index: String(section.index),
    level: Number(section.level ?? 0),
    line: section.line ?? "",
    anchor: section.anchor ?? "",
  }))
}

export async function wikitext(title: string, section?: string): Promise<{ title: string; section: string | null; text: string }> {
  const params: Record<string, string> = { action: "parse", page: pageTitle(title), prop: "wikitext" }
  if (section) params.section = section
  const data = await api(params)
  const text = data?.parse?.wikitext
  if (typeof text !== "string") throw new PcgwError(`no wikitext for ${title}`)
  return { title: data.parse.title ?? title, section: section ?? null, text }
}

export async function links(title: string, limit: number): Promise<string[]> {
  const data = await api({
    action: "query",
    titles: pageTitle(title),
    prop: "links",
    pllimit: String(limit),
    plnamespace: "0",
  })
  const pages = Object.values(data?.query?.pages ?? {}) as any[]
  const list = pages.flatMap((page) => page?.links ?? [])
  return list.map((link: any) => link.title)
}

export async function categories(title: string): Promise<string[]> {
  const data = await api({ action: "query", titles: pageTitle(title), prop: "categories", cllimit: "50" })
  const pages = Object.values(data?.query?.pages ?? {}) as any[]
  const list = pages.flatMap((page) => page?.categories ?? [])
  return list.map((category: any) => category.title)
}

export function formatSections(title: string, list: Section[]): string {
  const lines = list.map((section) => `${"  ".repeat(Math.max(0, section.level - 2))}${section.index}. ${section.line}`)
  return `# ${title}\n\n${lines.join("\n")}`
}

export function formatSearch(query: string, hits: SearchHit[]): string {
  if (hits.length === 0) return `No PCGamingWiki pages match "${query}".`
  const rows = hits.map((hit) => `- **${hit.title}** (${hit.words} words)\n  ${hit.snippet}`)
  return `# PCGamingWiki search: ${query}\n\n${rows.join("\n")}`
}
