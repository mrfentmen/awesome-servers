const API = "https://raw.communitydragon.org/latest/cdragon/tft/en_us.json";
export class TftError extends Error {
}
let cache = null;
async function load() {
    if (cache && Date.now() - cache.at < 6 * 60 * 60 * 1000)
        return cache.value;
    let json;
    try {
        const response = await fetch(API, { signal: AbortSignal.timeout(25000) });
        if (!response.ok)
            throw new TftError(`Community Dragon answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof TftError)
            throw error;
        throw new TftError(`Community Dragon unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!Array.isArray(json.setData))
        throw new TftError("Community Dragon returned no TFT sets");
    cache = { at: Date.now(), value: json };
    return json;
}
export async function champions(setNumber, limit) {
    const json = await load();
    const sets = json.setData ?? [];
    const chosen = setNumber
        ? sets.find((set) => String(set.number) === setNumber.trim())
        : [...sets].sort((a, b) => (b.number ?? 0) - (a.number ?? 0))[0];
    if (!chosen || !Array.isArray(chosen.champions)) {
        throw new TftError(`No TFT set ${setNumber ?? "found"}`);
    }
    const list = chosen.champions
        .filter((champion) => champion.name)
        .map((champion) => ({
        id: champion.apiName ?? "unknown",
        name: champion.name,
        cost: typeof champion.cost === "number" ? `${champion.cost} gold` : "unknown",
        traits: (champion.traits ?? [])
            .map((trait) => trait.name ?? "")
            .filter(Boolean)
            .slice(0, 4)
            .join(", "),
    }))
        .sort((a, b) => a.name.localeCompare(b.name));
    if (list.length === 0)
        throw new TftError(`No champions in TFT set ${chosen.number ?? "?"}`);
    return { set: chosen.name ?? `set ${chosen.number ?? "?"}`, list: list.slice(0, limit) };
}
export function formatChampions(set, list) {
    const lines = list.map((champion, index) => {
        const traits = champion.traits ? ` — traits: ${champion.traits}` : "";
        return `${index + 1}. ${champion.name} — ${champion.cost}${traits}`;
    });
    return `# Teamfight Tactics: ${set}\n\n${lines.join("\n")}`;
}
