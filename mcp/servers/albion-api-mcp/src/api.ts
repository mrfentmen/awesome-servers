const API = "https://gameinfo.albiononline.com/api/gameinfo/items"

export class AlbionItemError extends Error {}

interface RawItem {
  uniqueName?: string
  itemType?: string
  shopCategory?: string | null
  shopSubCategory1?: string | null
  tier?: number | string | null
  enchantmentLevel?: number | null
  craftingRecipe?: { craftResource?: string | null } | null
}

export interface AlbionItem {
  id: string
  type: string
  category: string
  tier: string
  enchant: string
  resource: string
}

export async function item(itemId: string): Promise<AlbionItem> {
  const id = itemId.trim().toUpperCase()
  if (!/^[A-Z0-9_@]{2,40}$/.test(id)) throw new AlbionItemError(`not an Albion item id: ${itemId}`)
  let json: RawItem
  try {
    const response = await fetch(`${API}/${encodeURIComponent(id)}/data`, {
      signal: AbortSignal.timeout(25000),
    })
    if (response.status === 404) throw new AlbionItemError(`Albion has no item ${id}`)
    if (!response.ok) throw new AlbionItemError(`Albion answered ${response.status}`)
    json = (await response.json()) as RawItem
  } catch (error) {
    if (error instanceof AlbionItemError) throw error
    throw new AlbionItemError(`Albion unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!json.uniqueName) throw new AlbionItemError(`Albion has no item ${id}`)
  const enchanted = id.match(/@(\d)$/)
  return {
    id: json.uniqueName,
    type: json.itemType ?? "unknown",
    category: json.shopCategory ?? json.shopSubCategory1 ?? "unknown",
    tier: typeof json.tier === "number" ? `T${json.tier}` : (json.tier ?? "unknown"),
    enchant: enchanted?.[1] ?? String(json.enchantmentLevel ?? 0),
    resource: json.craftingRecipe?.craftResource ?? "no recipe",
  }
}

export function formatItem(find: AlbionItem): string {
  return [
    `# Albion item ${find.id}`,
    "",
    `- Type: ${find.type}`,
    `- Category: ${find.category}`,
    `- Tier: ${find.tier}`,
    `- Enchantment: ${find.enchant}`,
    `- Craft resource: ${find.resource}`,
  ].join("\n")
}
