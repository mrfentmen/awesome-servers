const H = {
  "User-Agent": "mrfentmen-fandom-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class FandomError extends Error {}

interface SearchResponse {
  query?: {
    search?: { title?: string; snippet?: string; wordcount?: number }[]
  }
}

export interface WikiHit {
  title: string
  snippet: string
  words: number
  url: string
}

function clean(value: string): string {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

export async function search(wiki: string, query: string, limit: number): Promise<WikiHit[]> {
  const host = wiki.trim().toLowerCase()
  if (!/^[a-z0-9-]{2,40}$/.test(host)) throw new FandomError(`not a Fandom wiki: ${wiki}`)
  const url = new URL(`https://${host}.fandom.com/api.php`)
  url.searchParams.set("action", "query")
  url.searchParams.set("list", "search")
  url.searchParams.set("srsearch", query)
  url.searchParams.set("srlimit", String(limit))
  url.searchParams.set("format", "json")
  let json: SearchResponse
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new FandomError(`${host}.fandom.com answered ${response.status}`)
    json = (await response.json()) as SearchResponse
  } catch (error) {
    if (error instanceof FandomError) throw error
    throw new FandomError(`Fandom unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const hits = json.query?.search ?? []
  const list = hits
    .filter((hit) => hit.title)
    .map((hit) => ({
      title: hit.title as string,
      snippet: clean(hit.snippet ?? "").slice(0, 200),
      words: hit.wordcount ?? 0,
      url: `https://${host}.fandom.com/wiki/${encodeURIComponent((hit.title as string).replace(/ /g, "_"))}`,
    }))
  if (list.length === 0) throw new FandomError(`No pages on ${host}.fandom.com match "${query}"`)
  return list
}

export function formatSearch(wiki: string, query: string, list: WikiHit[]): string {
  const lines = list.map((hit, index) => {
    return `${index + 1}. ${hit.title} — ${hit.url}${hit.snippet ? `\n   ${hit.snippet}` : ""}`
  })
  return `# ${wiki}.fandom.com: ${query}\n\n${lines.join("\n")}`
}
