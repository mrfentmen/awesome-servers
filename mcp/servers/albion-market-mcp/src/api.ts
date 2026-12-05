const API = "https://west.albion-online-data.com/api/v2/stats/prices"

export class AlbionMarketError extends Error {}

interface RawPrice {
  item_id?: string
  city?: string
  quality?: number
  sell_price_min?: number
  sell_price_min_date?: string
  buy_price_max?: number
  buy_price_max_date?: string
}

export interface MarketRow {
  city: string
  quality: string
  sell: string
  buy: string
}

export interface Market {
  item: string
  rows: MarketRow[]
}

function price(value: number | undefined): string {
  return typeof value === "number" && value > 0 ? String(value) : "none"
}

export async function prices(itemId: string, locations: string): Promise<Market> {
  const id = itemId.trim().toUpperCase()
  if (!/^[A-Z0-9_@]{2,40}$/.test(id)) throw new AlbionMarketError(`not an Albion item id: ${itemId}`)
  const places = locations
    .split(",")
    .map((place) => place.trim())
    .filter(Boolean)
    .slice(0, 6)
  if (places.length === 0) throw new AlbionMarketError("at least one location is required")
  const url = `${API}/${encodeURIComponent(id)}.json?locations=${encodeURIComponent(places.join(","))}`
  let json: RawPrice[]
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new AlbionMarketError(`Albion data answered ${response.status}`)
    json = (await response.json()) as RawPrice[]
  } catch (error) {
    if (error instanceof AlbionMarketError) throw error
    throw new AlbionMarketError(`Albion data unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json) || json.length === 0) throw new AlbionMarketError(`No prices for ${id}`)
  const rows = json
    .filter((row) => row.city && (row.sell_price_min ?? 0) > 0)
    .slice(0, 24)
    .map((row) => ({
      city: row.city as string,
      quality: String(row.quality ?? 1),
      sell: price(row.sell_price_min),
      buy: price(row.buy_price_max),
    }))
  if (rows.length === 0) throw new AlbionMarketError(`No sell prices for ${id} in those cities`)
  return { item: id, rows }
}

export function formatMarket(find: Market): string {
  const lines = find.rows.map((row, index) => {
    return `${index + 1}. ${row.city} — quality ${row.quality} — sell ${row.sell} — buy ${row.buy}`
  })
  return `# Albion prices for ${find.item}\n\n${lines.join("\n")}`
}
