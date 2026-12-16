const API = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/stickers.json";
export class Cs2StickersError extends Error {
}
export async function stickers(limit) {
    let json;
    try {
        const response = await fetch(API, { signal: AbortSignal.timeout(60000) });
        if (!response.ok)
            throw new Cs2StickersError(`ByMykel answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof Cs2StickersError)
            throw error;
        throw new Cs2StickersError(`ByMykel unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!Array.isArray(json))
        throw new Cs2StickersError("ByMykel returned no stickers");
    const list = json
        .filter((sticker) => sticker.name)
        .map((sticker) => ({
        id: sticker.id ?? "unknown",
        name: sticker.name,
        rarity: sticker.rarity?.name ?? "unknown",
        type: sticker.type ?? "unknown",
        effect: sticker.effect ?? "none",
    }))
        .sort((a, b) => a.name.localeCompare(b.name));
    if (list.length === 0)
        throw new Cs2StickersError("ByMykel returned no stickers");
    return list.slice(0, limit);
}
export function formatStickers(list) {
    const lines = list.map((sticker, index) => {
        return `${index + 1}. ${sticker.name} — ${sticker.rarity} — ${sticker.type} — effect ${sticker.effect}`;
    });
    return `# CS2 stickers\n\n${lines.join("\n")}`;
}
