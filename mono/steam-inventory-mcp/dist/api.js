const API = "https://steamcommunity.com/inventory";
export class SteamInventoryError extends Error {
}
export async function inventory(steamId, appId, contextId, limit) {
    if (!/^\d{17}$/.test(steamId.trim()))
        throw new SteamInventoryError(`not a Steam id: ${steamId}`);
    if (!/^\d+$/.test(appId.trim()))
        throw new SteamInventoryError(`not an app id: ${appId}`);
    if (!/^\d+$/.test(contextId.trim()))
        throw new SteamInventoryError(`not a context id: ${contextId}`);
    const url = `${API}/${steamId.trim()}/${appId.trim()}/${contextId.trim()}?l=en&count=${limit}`;
    let json;
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
        if (response.status === 403)
            throw new SteamInventoryError("this inventory is private");
        if (response.status === 404)
            throw new SteamInventoryError("Steam has no such inventory");
        if (!response.ok)
            throw new SteamInventoryError(`Steam answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof SteamInventoryError)
            throw error;
        throw new SteamInventoryError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!json?.assets || !Array.isArray(json.assets) || json.assets.length === 0) {
        throw new SteamInventoryError("this inventory is empty or private");
    }
    const names = new Map((json.descriptions ?? []).map((entry) => [
        entry.classid ?? "",
        `${entry.market_name ?? entry.name ?? "unknown"}${entry.tradable ? " (tradable)" : " (not tradable)"}`,
    ]));
    return {
        total: String(json.total_inventory_count ?? json.assets.length),
        items: json.assets
            .slice(0, limit)
            .map((asset) => `${names.get(asset.classid ?? "") ?? "unknown item"} x${asset.amount ?? "1"} — asset ${asset.assetid ?? "?"}`),
    };
}
export function formatInventory(steamId, find) {
    return [
        `# Steam inventory ${steamId}`,
        "",
        `- Total items: ${find.total}`,
        "",
        ...find.items.map((item, index) => `${index + 1}. ${item}`),
    ].join("\n");
}
