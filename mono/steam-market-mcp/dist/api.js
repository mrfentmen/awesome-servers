const MARKET = "https://steamcommunity.com/market/priceoverview/";
const H = {
    "User-Agent": "mrfentmen-steam-market-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class SteamMarketError extends Error {
}
export function normaliseAppId(value) {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed))
        throw new SteamMarketError(`not a Steam app id: ${value}`);
    return trimmed;
}
async function fetchPrice(appid, item, currency) {
    const url = new URL(MARKET);
    url.searchParams.set("appid", appid);
    url.searchParams.set("currency", String(currency));
    url.searchParams.set("market_hash_name", item);
    let json;
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new SteamMarketError(`Steam market answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof SteamMarketError)
            throw error;
        throw new SteamMarketError(`Steam market unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!json.success)
        throw new SteamMarketError(`Steam has no market price for "${item}" in app ${appid}`);
    return {
        appid,
        item,
        currency,
        lowest: json.lowest_price ?? "unknown",
        median: json.median_price ?? "unknown",
        volume: json.volume ?? "unknown",
    };
}
export async function price(appid, item, currency) {
    return fetchPrice(normaliseAppId(appid), item.trim(), currency);
}
export function formatPrice(value) {
    const listing = `https://steamcommunity.com/market/listings/${value.appid}/${encodeURIComponent(value.item)}`;
    return [
        `# ${value.item} (app ${value.appid})`,
        "",
        `- Lowest: ${value.lowest}`,
        `- Median: ${value.median}`,
        `- Sold in 24h: ${value.volume}`,
        `- ${listing}`,
    ].join("\n");
}
