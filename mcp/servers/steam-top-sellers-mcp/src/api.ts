const API = "https://store.steampowered.com/api/featuredcategories"

export class SteamTopSellersError extends Error {}

interface RawItem {
  id?: number
  name?: string
  final_price?: number
  currency?: string | null
  discount_percent?: number
}

interface RawCategories {
  top_sellers?: { items?: RawItem[] }
}

export interface TopSeller {
  appId: string
  name: string
  price: string
  discount: string
}

export async function topSellers(country: string, limit: number): Promise<TopSeller[]> {
  const cc = country.trim().toLowerCase() || "us"
  if (!/^[a-z]{2}$/.test(cc)) throw new SteamTopSellersError(`not a country code: ${country}`)
  let json: RawCategories
  try {
    const response = await fetch(`${API}?cc=${cc}&l=en`, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new SteamTopSellersError(`Steam answered ${response.status}`)
    json = (await response.json()) as RawCategories
  } catch (error) {
    if (error instanceof SteamTopSellersError) throw error
    throw new SteamTopSellersError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const items = json.top_sellers?.items ?? []
  if (items.length === 0) throw new SteamTopSellersError(`Steam returned no top sellers for ${cc}`)
  return items.slice(0, limit).map((item) => {
    const cents = item.final_price ?? 0
    return {
      appId: String(item.id ?? "unknown"),
      name: item.name ?? "unknown",
      price: cents > 0 ? `${(cents / 100).toFixed(2)} ${item.currency ?? ""}`.trim() : "free or not sold",
      discount: item.discount_percent ? `${item.discount_percent}% off` : "no discount",
    }
  })
}

export function formatTopSellers(country: string, list: TopSeller[]): string {
  const lines = list.map((item, index) => {
    return `${index + 1}. ${item.name} — ${item.price} — ${item.discount} — app ${item.appId}`
  })
  return `# Steam top sellers (${country})\n\n${lines.join("\n")}`
}
