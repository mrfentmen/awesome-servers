const API = "https://api.beatsaver.com";
const H = {
    "User-Agent": "mrfentmen-beatsaver-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    Accept: "application/json",
};
export class BeatSaverError extends Error {
}
function clock(seconds) {
    if (typeof seconds !== "number" || seconds <= 0)
        return "unknown";
    const total = Math.round(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
async function get(url) {
    try {
        const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) });
        if (!response.ok)
            throw new BeatSaverError(`BeatSaver answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof BeatSaverError)
            throw error;
        throw new BeatSaverError(`BeatSaver unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export async function latestMaps(limit) {
    const url = new URL(`${API}/maps/latest`);
    const json = await get(url);
    const docs = json.docs;
    if (!Array.isArray(docs))
        throw new BeatSaverError("BeatSaver returned no maps");
    return docs
        .filter((map) => map.id && map.metadata?.songName)
        .slice(0, limit)
        .map((map) => {
        const score = map.stats?.score;
        return {
            id: map.id,
            song: map.metadata?.songName,
            artist: map.metadata?.songAuthorName ?? "unknown artist",
            mapper: map.metadata?.levelAuthorName ?? "unknown mapper",
            duration: clock(map.metadata?.duration),
            score: typeof score === "number" ? score.toFixed(1) : "unrated",
        };
    });
}
export function formatMaps(list) {
    const lines = list.map((map, index) => {
        return `${index + 1}. ${map.song} — ${map.artist} — mapped by ${map.mapper} — ${map.duration} — ${map.score}% — https://beatsaver.com/maps/${map.id}`;
    });
    return `# Latest Beat Saber maps\n\n${lines.join("\n")}`;
}
