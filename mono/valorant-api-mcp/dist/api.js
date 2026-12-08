const API = "https://valorant-api.com/v1";
const H = {
    "User-Agent": "mrfentmen-valorant-api-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class ValorantError extends Error {
}
async function get(path) {
    try {
        const response = await fetch(`${API}${path}`, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new ValorantError(`valorant-api.com answered ${response.status}`);
        const json = (await response.json());
        if (json.data === undefined)
            throw new ValorantError(`valorant-api.com returned no data for ${path}`);
        return json.data;
    }
    catch (error) {
        if (error instanceof ValorantError)
            throw error;
        throw new ValorantError(`valorant-api.com unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function agents() {
    const data = await get("/agents?isPlayableCharacter=true");
    return data
        .filter((agent) => agent.isPlayableCharacter && agent.displayName)
        .map((agent) => `${agent.displayName} — ${agent.role?.displayName ?? "no role"}`)
        .sort();
}
export function formatAgents(list) {
    return `# Valorant agents\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`;
}
export async function maps() {
    const data = await get("/maps");
    return data
        .filter((map) => map.displayName)
        .map((map) => map.displayName)
        .sort();
}
export function formatMaps(list) {
    return `# Valorant maps\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`;
}
export async function weapons() {
    const data = await get("/weapons");
    return data
        .filter((weapon) => weapon.displayName)
        .map((weapon) => {
        const cost = weapon.shopData?.cost;
        return `${weapon.displayName} — ${typeof cost === "number" && cost > 0 ? `${cost} credits` : "not sold"}`;
    })
        .sort();
}
export function formatWeapons(list) {
    return `# Valorant weapons\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`;
}
export async function ranks() {
    const data = await get("/competitivetiers");
    const latest = data[data.length - 1];
    const tiers = latest?.tiers ?? [];
    if (tiers.length === 0)
        throw new ValorantError("valorant-api.com returned no competitive tiers");
    return tiers
        .filter((tier) => tier.tierName && !/^unused\d*$/i.test(tier.tierName))
        .map((tier) => tier.tierName);
}
export function formatRanks(list) {
    return `# Valorant ranks\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`;
}
