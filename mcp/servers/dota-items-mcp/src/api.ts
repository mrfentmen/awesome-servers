const API = "https://api.opendota.com/api/constants/items"

const H = {
  "User-Agent": "mrfentmen-dota-items-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaItemsError extends Error {}

interface RawItem {
  dname?: string
  cost?: number | null
  qual?: string | null
  abilities?: { title?: string }[]
}

export interface GameItem {
  slug: string
  name: string
  cost: string
  quality: string
  abilities: string
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new DotaItemsError(`OpenDota answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof DotaItemsError) throw error
    throw new DotaItemsError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function items(query: string | undefined, limit: number): Promise<GameItem[]> {
  const json = await get<Record<string, RawItem>>(API)
  const wanted = query?.trim().toLowerCase()
  const list = Object.entries(json ?? {})
    .filter(([slug, item]) => item.dname && (!wanted || `${item.dname} ${slug}`.toLowerCase().includes(wanted)))
    .map(([slug, item]) => ({
      slug,
      name: item.dname as string,
      cost: typeof item.cost === "number" ? `${item.cost} gold` : "no cost",
      quality: item.qual ?? "unknown",
      abilities: (item.abilities ?? [])
        .map((ability) => ability.title ?? "")
        .filter(Boolean)
        .slice(0, 3)
        .join(", "),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new DotaItemsError(`No Dota items match "${query}"`)
  return list.slice(0, limit)
}

export function formatItems(query: string | undefined, list: GameItem[]): string {
  const lines = list.map((item, index) => {
    const abilities = item.abilities ? ` — ${item.abilities}` : ""
    return `${index + 1}. ${item.name} (${item.slug}) — ${item.cost} — ${item.quality}${abilities}`
  })
  return `# Dota 2 items${query ? `: ${query}` : ""}\n\n${lines.join("\n")}`
}
