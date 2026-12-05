const MARKET = "https://steamcommunity.com/market/priceoverview/"

const H = {
  "User-Agent": "mrfentmen-steam-market-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class SteamMarketError extends Error {}

export function normaliseAppId(value: string): string {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) throw new SteamMarketError(`not a Steam app id: ${value}`)
  return trimmed
}

interface RawPrice {
  success?: boolean
  lowest_price?: string
  median_price?: string
  volume?: string
}

export interface Price {
  appid: string
  item: string
  currency: number
  lowest: string
  median: string
  volume: string
}

async function fetchPrice(appid: string, item: string, currency: number): Promise<Price> {
  const url = new URL(MARKET)
  url.searchParams.set("appid", appid)
  url.searchParams.set("currency", String(currency))
  url.searchParams.set("market_hash_name", item)
  let json: RawPrice
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new SteamMarketError(`Steam market answered ${response.status}`)
    json = (await response.json()) as RawPrice
  } catch (error) {
    if (error instanceof SteamMarketError) throw error
    throw new SteamMarketError(`Steam market unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!json.success) throw new SteamMarketError(`Steam has no market price for "${item}" in app ${appid}`)
  return {
    appid,
    item,
    currency,
    lowest: json.lowest_price ?? "unknown",
    median: json.median_price ?? "unknown",
    volume: json.volume ?? "unknown",
  }
}

export async function price(appid: string, item: string, currency: number): Promise<Price> {
  return fetchPrice(normaliseAppId(appid), item.trim(), currency)
}

export function formatPrice(value: Price): string {
  const listing = `https://steamcommunity.com/market/listings/${value.appid}/${encodeURIComponent(value.item)}`
  return [
    `# ${value.item} (app ${value.appid})`,
    "",
    `- Lowest: ${value.lowest}`,
    `- Median: ${value.median}`,
    `- Sold in 24h: ${value.volume}`,
    `- ${listing}`,
  ].join("\n")
}
