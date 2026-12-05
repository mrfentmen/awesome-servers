const API = "https://mods.factorio.com/api/mods"

const H = {
  "User-Agent": "mrfentmen-factorio-mods-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class FactorioError extends Error {}

interface RawMod {
  name?: string
  title?: string
  owner?: string
  summary?: string
  downloads_count?: number
  latest_release?: { version?: string }
}

interface Response {
  results?: RawMod[]
  pagination?: { count?: number }
}

export interface Mod {
  name: string
  title: string
  owner: string
  downloads: string
  version: string
  summary: string
  url: string
}

async function get(url: URL): Promise<Response> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new FactorioError(`Factorio mod portal answered ${response.status}`)
    return (await response.json()) as Response
  } catch (error) {
    if (error instanceof FactorioError) throw error
    throw new FactorioError(`Factorio mod portal unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function search(query: string, limit: number): Promise<Mod[]> {
  const url = new URL(API)
  url.searchParams.set("q", query)
  url.searchParams.set("page_size", String(limit))
  url.searchParams.set("sort", "downloads")
  const json = await get(url)
  const list = (json.results ?? [])
    .filter((mod) => mod.name)
    .map((mod) => ({
      name: mod.name as string,
      title: mod.title ?? (mod.name as string),
      owner: mod.owner ?? "unknown author",
      downloads: new Intl.NumberFormat("en-US").format(mod.downloads_count ?? 0),
      version: mod.latest_release?.version ?? "unknown",
      summary: (mod.summary ?? "").replace(/\s+/g, " ").trim().slice(0, 200),
      url: `https://mods.factorio.com/mod/${mod.name}`,
    }))
  if (list.length === 0) throw new FactorioError(`No Factorio mods match "${query}"`)
  return list
}

export function formatSearch(query: string, list: Mod[]): string {
  const lines = list.map((mod, index) => {
    const header = `${index + 1}. ${mod.title} (${mod.name}) — by ${mod.owner} — ${mod.downloads} downloads — ${mod.version}`
    return `${header}\n   ${mod.url}${mod.summary ? `\n   ${mod.summary}` : ""}`
  })
  return `# Factorio mods: ${query}\n\n${lines.join("\n")}`
}
