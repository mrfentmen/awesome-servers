const API = "https://api.scryfall.com/cards/search"

const H = {
  "User-Agent": "mrfentmen-mtg-scryfall-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class MtgCardsError extends Error {}

interface RawCard {
  name?: string
  set_name?: string
  type_line?: string
  mana_cost?: string
  rarity?: string
  prices?: { usd?: string | null }
}

interface RawSearch {
  data?: RawCard[]
  object?: string
  details?: string
}

export interface MtgCard {
  name: string
  set: string
  type: string
  mana: string
  rarity: string
  price: string
}

export async function cards(query: string, limit: number): Promise<MtgCard[]> {
  if (!query.trim()) throw new MtgCardsError("A search query is required")
  const params = new URLSearchParams({ q: query.trim(), order: "name" })
  let json: RawSearch
  try {
    const response = await fetch(`${API}?${params}`, { headers: H, signal: AbortSignal.timeout(25000) })
    if (response.status === 404) throw new MtgCardsError(`No Magic cards match "${query}"`)
    if (!response.ok) throw new MtgCardsError(`Scryfall answered ${response.status}`)
    json = (await response.json()) as RawSearch
  } catch (error) {
    if (error instanceof MtgCardsError) throw error
    throw new MtgCardsError(`Scryfall unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json.data) || json.data.length === 0) {
    throw new MtgCardsError(`No Magic cards match "${query}"`)
  }
  return json.data.slice(0, limit).map((card) => ({
    name: card.name ?? "unknown",
    set: card.set_name ?? "unknown set",
    type: card.type_line ?? "unknown type",
    mana: card.mana_cost ?? "",
    rarity: card.rarity ?? "unknown",
    price: card.prices?.usd ? `$${card.prices.usd}` : "no USD price",
  }))
}

export function formatCards(query: string, list: MtgCard[]): string {
  const lines = list.map((card, index) => {
    const mana = card.mana ? ` — ${card.mana}` : ""
    return `${index + 1}. ${card.name} — ${card.set} — ${card.type}${mana} — ${card.rarity} — ${card.price}`
  })
  return `# Magic cards: ${query}\n\n${lines.join("\n")}`
}
