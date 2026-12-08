const API = "https://store.steampowered.com/api/featuredcategories";
export class SteamNewReleasesError extends Error {
}
export async function newReleases(country, limit) {
    const cc = country.trim().toLowerCase() || "us";
    if (!/^[a-z]{2}$/.test(cc))
        throw new SteamNewReleasesError(`not a country code: ${country}`);
    let json;
    try {
        const response = await fetch(`${API}?cc=${cc}&l=en`, { signal: AbortSignal.timeout(25000) });
        if (!response.ok)
            throw new SteamNewReleasesError(`Steam answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof SteamNewReleasesError)
            throw error;
        throw new SteamNewReleasesError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    const items = json.new_releases?.items ?? [];
    if (items.length === 0)
        throw new SteamNewReleasesError(`Steam returned no new releases for ${cc}`);
    return items.slice(0, limit).map((item) => {
        const cents = item.final_price ?? 0;
        return {
            appId: String(item.id ?? "unknown"),
            name: item.name ?? "unknown",
            price: cents > 0 ? `${(cents / 100).toFixed(2)} ${item.currency ?? ""}`.trim() : "free or not sold",
            discount: item.discount_percent ? `${item.discount_percent}% off` : "no discount",
        };
    });
}
export function formatNewReleases(country, list) {
    const lines = list.map((item, index) => {
        return `${index + 1}. ${item.name} — ${item.price} — ${item.discount} — app ${item.appId}`;
    });
    return `# Steam new releases (${country})\n\n${lines.join("\n")}`;
}
