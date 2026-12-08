const API = "https://www.speedrun.com/api/v1";
const H = {
    "User-Agent": "mrfentmen-speedrun-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class SpeedrunError extends Error {
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new SpeedrunError(`Speedrun.com answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof SpeedrunError)
            throw error;
        throw new SpeedrunError(`Speedrun.com unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
function nameOf(names) {
    return names?.international ?? names?.twitch ?? names?.japanese ?? "unnamed";
}
function toGame(raw) {
    if (!raw.id)
        throw new SpeedrunError("Speedrun.com returned a game with no id");
    return {
        id: raw.id,
        name: nameOf(raw.names),
        abbreviation: raw.abbreviation ?? "",
        released: raw.released ?? "",
        url: raw.weblink ?? `https://www.speedrun.com/${raw.id}`,
    };
}
function clock(seconds) {
    if (typeof seconds !== "number")
        return "unknown";
    const total = Math.round(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hours > 0)
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    return `${minutes}:${String(secs).padStart(2, "0")}`;
}
export async function searchGames(term, limit) {
    const url = new URL(`${API}/games`);
    url.searchParams.set("name", term);
    url.searchParams.set("max", String(limit));
    const json = await get(url);
    const games = (json.data ?? []).map(toGame);
    if (games.length === 0)
        throw new SpeedrunError(`Speedrun.com has no game named "${term}"`);
    return games;
}
export function formatGames(term, games) {
    const lines = games.map((game, index) => {
        return `${index + 1}. ${game.name} (${game.id})${game.released ? ` — released ${game.released}` : ""} — ${game.url}`;
    });
    return `# Speedrun games: ${term}\n\n${lines.join("\n")}`;
}
async function gameById(id) {
    const url = new URL(`${API}/games/${encodeURIComponent(id)}`);
    const json = await get(url);
    if (!json.data)
        throw new SpeedrunError(`Speedrun.com has no game ${id}`);
    return toGame(json.data);
}
export async function game(id) {
    const [found, categories] = await Promise.all([gameById(id), categoriesOf(id)]);
    return { game: found, categories };
}
async function categoriesOf(id) {
    const url = new URL(`${API}/games/${encodeURIComponent(id)}/categories`);
    const json = await get(url);
    return (json.data ?? [])
        .filter((category) => category.id && category.name)
        .map((category) => ({
        id: category.id,
        name: category.name,
        type: category.type ?? "unknown",
        url: category.weblink ?? "",
    }));
}
export function formatGame(item, categories) {
    const list = categories.length > 0
        ? categories.map((category) => `${category.name} (${category.id})`).join(", ")
        : "none published";
    return [
        `# ${item.name} (${item.id})`,
        "",
        `- Abbreviation: ${item.abbreviation || "unknown"}`,
        `- Released: ${item.released || "unknown"}`,
        `- Categories: ${list}`,
        `- ${item.url}`,
    ].join("\n");
}
export async function leaderboard(gameId, categoryId, top) {
    const url = new URL(`${API}/leaderboards/${encodeURIComponent(gameId)}/category/${encodeURIComponent(categoryId)}`);
    url.searchParams.set("top", String(top));
    url.searchParams.set("embed", "players");
    const json = await get(url);
    const runs = json.data?.runs;
    if (!Array.isArray(runs))
        throw new SpeedrunError(`Speedrun.com has no leaderboard for ${gameId} / ${categoryId}`);
    return runs.map((entry) => {
        const run = entry.run ?? entry;
        const player = run.players?.[0];
        return {
            place: entry.place ?? 0,
            player: player?.name ?? player?.id ?? "unknown",
            time: clock(run.times?.primary_t),
            date: run.date?.slice(0, 10) ?? "",
            url: run.weblink ?? "",
        };
    });
}
export function formatLeaderboard(gameId, categoryId, runs) {
    const lines = runs.map((run) => {
        return `${run.place}. ${run.player} — ${run.time}${run.date ? ` — ${run.date}` : ""} — ${run.url}`;
    });
    return `# Leaderboard ${gameId} / ${categoryId}\n\n${lines.join("\n")}`;
}
