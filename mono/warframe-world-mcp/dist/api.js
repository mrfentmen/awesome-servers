const API = "https://api.warframestat.us/pc";
export class WarframeError extends Error {
}
async function get(url) {
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
        if (!response.ok)
            throw new WarframeError(`Warframe Stat answered ${response.status}`);
        return (await response.json());
    }
    catch (error) {
        if (error instanceof WarframeError)
            throw error;
        throw new WarframeError(`Warframe Stat unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
function cycle(value) {
    if (!value?.state)
        return "unknown";
    return `${value.state} (${value.timeLeft ?? "time unknown"})`;
}
function clean(text) {
    return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
}
export async function world() {
    const json = await get(API);
    if (!json.buildLabel)
        throw new WarframeError("Warframe Stat returned no world state");
    const trader = json.voidTrader;
    return {
        build: json.buildLabel,
        updated: (json.timestamp ?? "").replace("T", " ").slice(0, 19) || "unknown",
        cetus: cycle(json.cetusCycle),
        vallis: cycle(json.vallisCycle),
        cambion: cycle(json.cambionCycle),
        trader: trader?.character
            ? `${trader.character} at ${trader.location ?? "unknown"} — ${trader.active ? "here now" : "not here yet"}`
            : "no void trader data",
        news: (json.news ?? [])
            .map((item) => clean(item.message ?? ""))
            .filter(Boolean)
            .slice(0, 3),
    };
}
export function formatWorld(find) {
    return [
        "# Warframe world state",
        "",
        `- Build: ${find.build}`,
        `- Updated: ${find.updated}`,
        `- Cetus cycle: ${find.cetus}`,
        `- Orb Vallis cycle: ${find.vallis}`,
        `- Cambion Drift cycle: ${find.cambion}`,
        `- Void Trader: ${find.trader}`,
        "",
        ...find.news.map((line, index) => `${index + 1}. ${line}`),
    ].join("\n");
}
