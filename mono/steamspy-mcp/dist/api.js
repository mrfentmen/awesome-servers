const API = "https://steamspy.com/api.php";
const H = {
    "User-Agent": "mrfentmen-steamspy-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class SteamSpyError extends Error {
}
export function normaliseAppId(value) {
    const trimmed = value.trim();
    const fromUrl = trimmed.match(/(?:store\.steampowered\.com\/app)\/(\d+)/);
    const id = fromUrl ? fromUrl[1] : trimmed;
    if (!/^\d+$/.test(id))
        throw new SteamSpyError(`not a Steam app id: ${value}`);
    return id;
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new SteamSpyError(`SteamSpy answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof SteamSpyError)
            throw error;
        throw new SteamSpyError(`SteamSpy unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
function counts(value) {
    if (typeof value !== "number")
        return "unknown";
    return new Intl.NumberFormat("en-US").format(value);
}
export async function app(appid) {
    const url = new URL(API);
    url.searchParams.set("request", "appdetails");
    url.searchParams.set("appid", appid);
    const json = await get(url);
    if (!json.name)
        throw new SteamSpyError(`SteamSpy has no app ${appid}`);
    return {
        appid,
        name: json.name,
        developer: json.developer ?? "unknown",
        publisher: json.publisher ?? "unknown",
        owners: json.owners ?? "unknown",
        ccu: counts(json.ccu),
        positive: counts(json.positive),
        negative: counts(json.negative),
        // SteamSpy hands tags back as an object of tag -> vote count, not a list.
        tags: Object.entries(json.tags ?? {})
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([tag]) => tag),
    };
}
export function formatApp(find) {
    return [
        `# ${find.name} (${find.appid})`,
        "",
        `- Developer: ${find.developer}`,
        `- Publisher: ${find.publisher}`,
        `- Owners: ${find.owners}`,
        `- Playing now: ${find.ccu}`,
        `- Reviews: ${find.positive} positive, ${find.negative} negative`,
        `- Top tags: ${find.tags.length > 0 ? find.tags.join(", ") : "none"}`,
        `- https://steamspy.com/app/${find.appid}`,
    ].join("\n");
}
