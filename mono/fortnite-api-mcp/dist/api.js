const API = "https://fortnite-api.com/v2";
export class FortniteError extends Error {
}
async function get(url) {
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
        if (response.status === 404)
            throw new FortniteError("Fortnite API has no entry for that name");
        if (!response.ok)
            throw new FortniteError(`Fortnite API answered ${response.status}`);
        const json = (await response.json());
        if (json.status && json.status !== 200)
            throw new FortniteError(`Fortnite API answered ${json.status}`);
        if (json.data === undefined)
            throw new FortniteError("Fortnite API returned no data");
        return json.data;
    }
    catch (error) {
        if (error instanceof FortniteError)
            throw error;
        throw new FortniteError(`Fortnite API unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
}
function value(input) {
    return input?.displayValue ?? input?.value ?? "unknown";
}
function cosmetic(data) {
    const intro = data.introduction;
    return [
        `# ${data.name ?? "Unknown cosmetic"}`,
        "",
        `- Type: ${value(data.type)}`,
        `- Rarity: ${value(data.rarity)}`,
        `- Series: ${value(data.series)}`,
        `- Added: ${data.added?.slice(0, 10) ?? "unknown"}${intro?.chapter ? ` (chapter ${intro.chapter}, season ${intro.season ?? "?"})` : ""}`,
        `- Icon: ${data.images?.smallIcon ?? "none"}`,
    ].join("\n");
}
export async function search(name) {
    const data = await get(`${API}/cosmetics/br/search?name=${encodeURIComponent(name.trim())}&language=en`);
    if (!data.name)
        throw new FortniteError(`No Fortnite cosmetic matches "${name}"`);
    return cosmetic(data);
}
export async function shop() {
    const data = await get(`${API}/shop?language=en`);
    const entries = data.entries ?? [];
    if (entries.length === 0)
        throw new FortniteError("The Fortnite item shop is empty");
    const picks = entries.slice(0, 10).map((entry, index) => {
        const items = (entry.items ?? []).map((item) => item.name ?? "unknown").join(" + ");
        const first = entry.items?.[0];
        const price = entry.finalPrice ?? first?.finalPrice;
        const rarity = value(first?.rarity);
        return `${index + 1}. ${items || entry.name || "unknown"} — ${value(first?.type)} · ${rarity}${price ? ` · ${price} V-Bucks` : ""}`;
    });
    return [
        "# Fortnite item shop",
        "",
        `- Updated: ${data.date?.slice(0, 10) ?? "today"}`,
        `- Entries today: ${entries.length}`,
        "",
        ...picks,
    ].join("\n");
}
