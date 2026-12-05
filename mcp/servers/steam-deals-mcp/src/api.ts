const BASE = "https://store.steampowered.com"

const H = {
  "User-Agent": "mrfentmen-steam-deals-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class SteamDealsError extends Error {}

export interface Item {
  name: string
  appid: number
  discount: number
  original: number | null
  final: number
  currency: string
}

interface RawItem {
  id?: number
  name?: string
  discount_percent?: number
  original_price?: number | null
  final_price?: number
  currency?: string
}

export type Category = "specials" | "top_sellers" | "new_releases"

async function fetchCategory(key: Category): Promise<{ name: string; items: Item[] }> {
  let json: Record<string, { name?: string; items?: RawItem[] }>
  try {
    const response = await fetch(`${BASE}/api/featuredcategories`, {
      headers: H,
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) throw new SteamDealsError(`Steam store answered ${response.status}`)
    json = (await response.json()) as typeof json
  } catch (error) {
    if (error instanceof SteamDealsError) throw error
    throw new SteamDealsError(`Steam store unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const category = json[key]
  if (!category?.items) throw new SteamDealsError(`Steam store has no ${key} category`)
  const items = category.items
    .filter((item) => item.name && item.id)
    .map((item) => ({
      name: item.name as string,
      appid: item.id as number,
      discount: item.discount_percent ?? 0,
      original: item.original_price ?? null,
      final: item.final_price ?? 0,
      currency: item.currency ?? "USD",
    }))
  return { name: category.name ?? key, items }
}

function price(cents: number | null, currency: string): string {
  if (cents === null) return "—"
  if (cents === 0) return "free"
  return `${(cents / 100).toFixed(2)} ${currency}`
}

export function formatDeals(heading: string, items: Item[]): string {
  if (items.length === 0) return `# ${heading}\n\nNothing matches right now.`
  const lines = items.map((item, index) => {
    const discount = item.discount > 0 ? `-${item.discount}%` : "no discount"
    return `${index + 1}. ${item.name} — ${discount}, ${price(item.final, item.currency)} (was ${price(item.original, item.currency)}) — https://store.steampowered.com/app/${item.appid}`
  })
  return `# ${heading}\n\n${lines.join("\n")}`
}

export async function specials(limit: number): Promise<string> {
  const { name, items } = await fetchCategory("specials")
  const discounted = items.filter((item) => item.discount > 0).slice(0, limit)
  return formatDeals(`${name} on Steam`, discounted)
}

export async function topSellers(limit: number): Promise<string> {
  const { name, items } = await fetchCategory("top_sellers")
  return formatDeals(`${name} on Steam`, items.slice(0, limit))
}

export async function newReleases(limit: number): Promise<string> {
  const { name, items } = await fetchCategory("new_releases")
  return formatDeals(`${name} on Steam`, items.slice(0, limit))
}
