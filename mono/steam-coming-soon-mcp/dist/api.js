const API = "https://store.steampowered.com/api/featuredcategories";
export class SteamComingSoonError extends Error {
}
export async function comingSoon(country, limit) {
    const cc = country.trim().toLowerCase() || "us";
    if (!/^[a-z]{2}$/.test(cc))
        throw new SteamComingSoonError(`not a country code: ${country}`);
    let json;
    try {
        const response = await fetch(`${API}?cc=${cc}&l=en`, { signal: AbortSignal.timeout(25000) });
        if (!response.ok)
            throw new SteamComingSoonError(`Steam answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof SteamComingSoonError)
            throw error;
        throw new SteamComingSoonError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    const items = json.coming_soon?.items ?? [];
    if (items.length === 0)
        throw new SteamComingSoonError(`Steam returned no coming soon games for ${cc}`);
    return items.slice(0, limit).map((item) => {
        const cents = item.final_price ?? 0;
        return {
            appId: String(item.id ?? "unknown"),
            name: item.name ?? "unknown",
            price: cents > 0 ? `${(cents / 100).toFixed(2)} ${item.currency ?? ""}`.trim() : "no price yet",
        };
    });
}
export function formatComingSoon(country, list) {
    const lines = list.map((item, index) => `${index + 1}. ${item.name} — ${item.price} — app ${item.appId}`);
    return `# Steam coming soon (${country})\n\n${lines.join("\n")}`;
}
