const API = "https://api.opendota.com/api";
const H = {
    "User-Agent": "mrfentmen-opendota-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class OpenDotaError extends Error {
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new OpenDotaError(`OpenDota answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof OpenDotaError)
            throw error;
        throw new OpenDotaError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function heroes() {
    const url = new URL(`${API}/heroes`);
    const json = await get(url);
    if (!Array.isArray(json))
        throw new OpenDotaError("OpenDota returned no hero list");
    return json
        .filter((hero) => hero.id && hero.localized_name)
        .map((hero) => ({
        id: hero.id,
        name: hero.localized_name,
        attribute: hero.primary_attr ?? "unknown",
        attack: hero.attack_type ?? "unknown",
        roles: hero.roles ?? [],
    }));
}
export function formatHeroes(list) {
    const lines = list.map((hero, index) => {
        const roles = hero.roles.length > 0 ? ` — ${hero.roles.join(", ")}` : "";
        return `${index + 1}. ${hero.name} (${hero.attribute}, ${hero.attack})${roles}`;
    });
    return `# Dota 2 heroes\n\n${lines.join("\n")}`;
}
