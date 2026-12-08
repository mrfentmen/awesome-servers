const STORE = "https://store.steampowered.com/api";
const H = {
    "User-Agent": "mrfentmen-steam-appdetails-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class SteamStoreError extends Error {
}
export function normaliseAppId(value) {
    const trimmed = value.trim();
    const fromUrl = trimmed.match(/store\.steampowered\.com\/app\/(\d+)/);
    const id = fromUrl ? fromUrl[1] : trimmed;
    if (!/^\d+$/.test(id))
        throw new SteamStoreError(`not a Steam app id: ${value}`);
    return id;
}
function strip(value) {
    return value
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
function money(cents, currency, discount) {
    if (cents === undefined)
        return "unknown";
    const unit = currency ?? "USD";
    const amount = cents === 0 ? "free" : `${(cents / 100).toFixed(2)} ${unit}`;
    return discount && discount > 0 ? `${amount} (-${discount}%)` : amount;
}
function platformsOf(value) {
    if (!value)
        return [];
    return ["windows", "mac", "linux"].filter((key) => value[key]);
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new SteamStoreError(`Steam store answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof SteamStoreError)
            throw error;
        throw new SteamStoreError(`Steam store unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function details(appid) {
    const url = new URL(`${STORE}/appdetails`);
    url.searchParams.set("appids", appid);
    url.searchParams.set("l", "english");
    url.searchParams.set("cc", "US");
    url.searchParams.set("filters", "basic,developers,publishers,genres,price_overview,platforms,release_date");
    const json = await get(url);
    const entry = json[appid];
    const data = entry?.data;
    if (!entry?.success || !data?.name)
        throw new SteamStoreError(`Steam store has no app ${appid}`);
    return {
        appid,
        name: data.name,
        type: data.type ?? "unknown",
        free: data.is_free === true,
        description: strip(data.short_description ?? ""),
        developers: data.developers ?? [],
        publishers: data.publishers ?? [],
        genres: (data.genres ?? []).map((genre) => genre.description ?? "").filter(Boolean),
        platforms: platformsOf(data.platforms),
        release: data.release_date?.date ?? "unknown",
        comingSoon: data.release_date?.coming_soon === true,
        price: data.is_free ? "free to play" : money(data.price_overview?.final, data.price_overview?.currency, data.price_overview?.discount_percent),
    };
}
export function formatDetails(item) {
    return [
        `# ${item.name} (app ${item.appid})`,
        "",
        `- Type: ${item.type}${item.comingSoon ? ", coming soon" : ""}`,
        `- Release: ${item.release}`,
        `- Price: ${item.price}`,
        `- Platforms: ${item.platforms.length > 0 ? item.platforms.join(", ") : "unknown"}`,
        `- Developers: ${item.developers.length > 0 ? item.developers.join(", ") : "unknown"}`,
        `- Publishers: ${item.publishers.length > 0 ? item.publishers.join(", ") : "unknown"}`,
        `- Genres: ${item.genres.length > 0 ? item.genres.join(", ") : "unknown"}`,
        item.description ? `\n${item.description}` : "",
        `\nhttps://store.steampowered.com/app/${item.appid}`,
    ]
        .filter((line) => line !== "")
        .join("\n");
}
export async function search(term, limit) {
    const url = new URL(`${STORE}/storesearch`);
    url.searchParams.set("term", term);
    url.searchParams.set("l", "english");
    url.searchParams.set("cc", "US");
    const json = await get(url);
    return (json.items ?? [])
        .filter((item) => item.id && item.name)
        .slice(0, limit)
        .map((item) => ({
        appid: item.id,
        name: item.name,
        price: money(item.price?.final, item.price?.currency, undefined),
        metascore: item.metascore ?? "",
        platforms: platformsOf(item.platforms),
    }));
}
export function formatSearch(term, hits) {
    if (hits.length === 0)
        return `# Steam store search: ${term}\n\nNo games match.`;
    const lines = hits.map((hit, index) => {
        const score = hit.metascore ? `, metascore ${hit.metascore}` : "";
        return `${index + 1}. ${hit.name} (app ${hit.appid}) — ${hit.price}${score} — https://store.steampowered.com/app/${hit.appid}`;
    });
    return `# Steam store search: ${term}\n\n${lines.join("\n")}`;
}
