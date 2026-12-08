const API = "https://gameinfo.albiononline.com/api/gameinfo/items";
export class AlbionItemError extends Error {
}
export async function item(itemId) {
    const id = itemId.trim().toUpperCase();
    if (!/^[A-Z0-9_@]{2,40}$/.test(id))
        throw new AlbionItemError(`not an Albion item id: ${itemId}`);
    let json;
    try {
        const response = await fetch(`${API}/${encodeURIComponent(id)}/data`, {
            signal: AbortSignal.timeout(25000),
        });
        if (response.status === 404)
            throw new AlbionItemError(`Albion has no item ${id}`);
        if (!response.ok)
            throw new AlbionItemError(`Albion answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof AlbionItemError)
            throw error;
        throw new AlbionItemError(`Albion unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!json.uniqueName)
        throw new AlbionItemError(`Albion has no item ${id}`);
    const enchanted = id.match(/@(\d)$/);
    return {
        id: json.uniqueName,
        type: json.itemType ?? "unknown",
        category: json.shopCategory ?? json.shopSubCategory1 ?? "unknown",
        tier: typeof json.tier === "number" ? `T${json.tier}` : (json.tier ?? "unknown"),
        enchant: enchanted?.[1] ?? String(json.enchantmentLevel ?? 0),
        resource: json.craftingRecipe?.craftResource ?? "no recipe",
    };
}
export function formatItem(find) {
    return [
        `# Albion item ${find.id}`,
        "",
        `- Type: ${find.type}`,
        `- Category: ${find.category}`,
        `- Tier: ${find.tier}`,
        `- Enchantment: ${find.enchant}`,
        `- Craft resource: ${find.resource}`,
    ].join("\n");
}
