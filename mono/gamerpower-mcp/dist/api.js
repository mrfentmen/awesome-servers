const API = "https://www.gamerpower.com/api";
const H = {
    "User-Agent": "mrfentmen-gamerpower-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class GamerPowerError extends Error {
}
function toGiveaway(raw) {
    if (typeof raw.id !== "number" || !raw.title)
        return null;
    return {
        id: raw.id,
        title: raw.title,
        worth: raw.worth ?? "N/A",
        platforms: raw.platforms ?? "unknown",
        type: raw.type ?? "unknown",
        status: raw.status ?? "unknown",
        end: raw.end_date ?? "unknown",
        url: raw.open_giveaway_url ?? "https://www.gamerpower.com",
        description: (raw.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
    };
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new GamerPowerError(`GamerPower answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof GamerPowerError)
            throw error;
        throw new GamerPowerError(`GamerPower unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function giveaways(platform, limit) {
    const url = new URL(`${API}/giveaways`);
    if (platform)
        url.searchParams.set("platform", platform);
    url.searchParams.set("limit", String(limit));
    const json = await get(url);
    const list = (Array.isArray(json) ? json : [])
        .map(toGiveaway)
        .filter((item) => item !== null);
    if (list.length === 0)
        throw new GamerPowerError(`No giveaways right now${platform ? ` for ${platform}` : ""}`);
    return list;
}
export function formatGiveaways(platform, list) {
    const lines = list.map((item, index) => {
        return `${index + 1}. ${item.title} — ${item.platforms} — ends ${item.end} — ${item.url}`;
    });
    return `# Game giveaways${platform ? ` (${platform})` : ""}\n\n${lines.join("\n")}`;
}
export async function giveaway(id) {
    const url = new URL(`${API}/giveaway`);
    url.searchParams.set("id", id);
    const raw = await get(url);
    const found = toGiveaway(raw ?? {});
    if (!found)
        throw new GamerPowerError(`GamerPower has no giveaway ${id}`);
    return found;
}
export function formatGiveaway(item) {
    return [
        `# ${item.title}`,
        "",
        `- Worth: ${item.worth}`,
        `- Platforms: ${item.platforms}`,
        `- Type: ${item.type}`,
        `- Status: ${item.status}`,
        `- Ends: ${item.end}`,
        `- ${item.url}`,
        item.description ? `\n${item.description.slice(0, 400)}` : "",
    ]
        .filter((line) => line !== "")
        .join("\n");
}
