const STATS = "https://api.steampowered.com/ISteamUserStats";
const H = {
    "User-Agent": "mrfentmen-steam-players-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class SteamStatsError extends Error {
}
export function normaliseAppId(value) {
    const trimmed = value.trim();
    const fromUrl = trimmed.match(/(?:store\.steampowered\.com\/app|steamcommunity\.com\/app)\/(\d+)/);
    const id = fromUrl ? fromUrl[1] : trimmed;
    if (!/^\d+$/.test(id))
        throw new SteamStatsError(`not a Steam app id: ${value}`);
    return id;
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new SteamStatsError(`Steam stats answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof SteamStatsError)
            throw error;
        throw new SteamStatsError(`Steam stats unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function currentPlayers(appid) {
    const url = new URL(`${STATS}/GetNumberOfCurrentPlayers/v1/`);
    url.searchParams.set("appid", appid);
    const json = await get(url);
    const count = json.response?.player_count;
    if (typeof count !== "number")
        throw new SteamStatsError(`Steam has no player count for app ${appid}`);
    return count;
}
export function formatPlayers(appid, count) {
    return `# Current players for app ${appid}\n\n${new Intl.NumberFormat("en-US").format(count)} players right now.`;
}
export async function globalAchievements(appid) {
    const url = new URL(`${STATS}/GetGlobalAchievementPercentagesForApp/v2/`);
    url.searchParams.set("gameid", appid);
    const json = await get(url);
    const items = json.achievementpercentages?.achievements;
    if (!Array.isArray(items))
        throw new SteamStatsError(`Steam has no global achievements for app ${appid}`);
    return items
        .filter((item) => item.name && typeof item.percent === "number")
        .map((item) => ({ name: item.name, percent: item.percent }))
        .sort((a, b) => a.percent - b.percent);
}
export function formatAchievements(appid, achievements, top) {
    if (achievements.length === 0)
        return `# Global achievements for app ${appid}\n\nThis game does not publish global achievements.`;
    const lines = achievements
        .slice(0, top)
        .map((item, index) => `${index + 1}. ${item.name} — ${item.percent.toFixed(1)}% of players`);
    return `# Global achievements for app ${appid}\n\nRarest first:\n\n${lines.join("\n")}`;
}
