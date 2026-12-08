const API = "https://www.cheapshark.com/api/1.0";
const H = {
    "User-Agent": "mrfentmen-cheapshark-deals-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class CheapSharkError extends Error {
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new CheapSharkError(`CheapShark answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof CheapSharkError)
            throw error;
        throw new CheapSharkError(`CheapShark unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function deals(store, limit) {
    const url = new URL(`${API}/deals`);
    if (store) {
        if (!/^\d+$/.test(store))
            throw new CheapSharkError(`not a store id: ${store}`);
        url.searchParams.set("storeID", store);
    }
    url.searchParams.set("pageSize", String(limit));
    url.searchParams.set("onSale", "1");
    const json = await get(url);
    const list = (Array.isArray(json) ? json : [])
        .filter((item) => item.title && item.salePrice)
        .map((item) => ({
        title: item.title,
        sale: `$${item.salePrice}`,
        normal: `$${item.normalPrice ?? item.salePrice}`,
        savings: typeof item.savings === "number" ? `${item.savings.toFixed(0)}% off` : "on sale",
        store: item.storeID ?? "unknown store",
        url: `https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(item.dealID ?? "")}`,
    }));
    if (list.length === 0)
        throw new CheapSharkError(`No deals right now${store ? ` on store ${store}` : ""}`);
    return list;
}
export function formatDeals(store, list) {
    const lines = list.map((deal, index) => {
        return `${index + 1}. ${deal.title} — ${deal.sale} (was ${deal.normal}) — ${deal.savings} — store ${deal.store} — ${deal.url}`;
    });
    return `# Game deals${store ? ` on store ${store}` : ""}\n\n${lines.join("\n")}`;
}
export async function stores() {
    const json = await get(new URL(`${API}/stores`));
    const list = (Array.isArray(json) ? json : [])
        .filter((item) => item.storeID && item.storeName && item.isActive === 1)
        .map((item) => ({ id: item.storeID, name: item.storeName }));
    if (list.length === 0)
        throw new CheapSharkError("CheapShark returned no stores");
    return list;
}
export function formatStores(list) {
    return `# CheapShark stores\n\n${list.map((store, index) => `${index + 1}. ${store.name} (${store.id})`).join("\n")}`;
}
