const BASE = "https://store.steampowered.com";
const H = {
    "User-Agent": "mrfentmen-steam-deals-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class SteamDealsError extends Error {
}
async function fetchCategory(key) {
    let json;
    try {
        const response = await fetch(`${BASE}/api/featuredcategories`, {
            headers: H,
            signal: AbortSignal.timeout(20000),
        });
        if (!response.ok)
            throw new SteamDealsError(`Steam store answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof SteamDealsError)
            throw error;
        throw new SteamDealsError(`Steam store unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    const category = json[key];
    if (!category?.items)
        throw new SteamDealsError(`Steam store has no ${key} category`);
    const items = category.items
        .filter((item) => item.name && item.id)
        .map((item) => ({
        name: item.name,
        appid: item.id,
        discount: item.discount_percent ?? 0,
        original: item.original_price ?? null,
        final: item.final_price ?? 0,
        currency: item.currency ?? "USD",
    }));
    return { name: category.name ?? key, items };
}
function price(cents, currency) {
    if (cents === null)
        return "—";
    if (cents === 0)
        return "free";
    return `${(cents / 100).toFixed(2)} ${currency}`;
}
export function formatDeals(heading, items) {
    if (items.length === 0)
        return `# ${heading}\n\nNothing matches right now.`;
    const lines = items.map((item, index) => {
        const discount = item.discount > 0 ? `-${item.discount}%` : "no discount";
        return `${index + 1}. ${item.name} — ${discount}, ${price(item.final, item.currency)} (was ${price(item.original, item.currency)}) — https://store.steampowered.com/app/${item.appid}`;
    });
    return `# ${heading}\n\n${lines.join("\n")}`;
}
export async function specials(limit) {
    const { name, items } = await fetchCategory("specials");
    const discounted = items.filter((item) => item.discount > 0).slice(0, limit);
    return formatDeals(`${name} on Steam`, discounted);
}
export async function topSellers(limit) {
    const { name, items } = await fetchCategory("top_sellers");
    return formatDeals(`${name} on Steam`, items.slice(0, limit));
}
export async function newReleases(limit) {
    const { name, items } = await fetchCategory("new_releases");
    return formatDeals(`${name} on Steam`, items.slice(0, limit));
}
