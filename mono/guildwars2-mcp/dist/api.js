const API = "https://api.guildwars2.com/v2";
export class Gw2Error extends Error {
}
async function get(url) {
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (response.status === 404)
            throw new Gw2Error("Guild Wars 2 API has no entry for that id");
        if (!response.ok)
            throw new Gw2Error(`Guild Wars 2 API answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof Gw2Error)
            throw error;
        throw new Gw2Error(`Guild Wars 2 API unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
function strip(text) {
    if (!text)
        return "none";
    return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400) || "none";
}
export async function item(id) {
    if (!Number.isInteger(id) || id <= 0)
        throw new Gw2Error("Item id must be a positive whole number");
    const json = await get(`${API}/items/${id}`);
    return [
        `# ${json.name ?? "Unknown item"}`,
        "",
        `- Id: ${json.id ?? id}`,
        `- Type: ${json.type ?? "unknown"}`,
        `- Rarity: ${json.rarity ?? "unknown"}`,
        `- Level: ${json.level ?? "none"}`,
        `- Binding: ${(json.flags ?? []).join(", ") || "none"}`,
        `- Description: ${strip(json.description)}`,
        `- Icon: ${json.icon ?? "none"}`,
    ].join("\n");
}
export async function build() {
    const json = await get(`${API}/build`);
    if (!json.id)
        throw new Gw2Error("Guild Wars 2 API returned no build id");
    return [`# Guild Wars 2 build`, "", `- Build: ${json.id}`].join("\n");
}
