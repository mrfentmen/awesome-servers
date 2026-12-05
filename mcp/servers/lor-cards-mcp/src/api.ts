const BASE = "https://dd.b.pvp.net/latest"
// Riot's CDN answers 403 without a browser user agent.
const UA = {
  "User-Agent": "Mozilla/5.0 (compatible; mrfentmen-lor-cards-mcp/1.0; +https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class LorCardsError extends Error {}

interface RawSet {
  name?: string
  nameRef?: string
}

interface RawCard {
  cardCode?: string
  name?: string
  cost?: number
  type?: string
  rarity?: string | null
}

async function load<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) })
    if (!response.ok) throw new LorCardsError(`Riot Data Dragon answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof LorCardsError) throw error
    throw new LorCardsError(`Riot Data Dragon unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export interface LorCard {
  id: string
  name: string
  cost: string
  type: string
  rarity: string
}

export async function cards(query: string | undefined, limit: number): Promise<{ set: string; list: LorCard[] }> {
  const globals = await load<{ sets?: RawSet[] }>(`${BASE}/core/en_us/data/globals-en_us.json`)
  const sets = (globals.sets ?? []).filter((set) => set.nameRef)
  const chosen = sets[sets.length - 1]
  if (!chosen || !chosen.nameRef) throw new LorCardsError("Riot Data Dragon returned no sets")
  // nameRef is like "Set6cde"; the file path is lowercase.
  const ref = chosen.nameRef.toLowerCase()
  const json = await load<RawCard[]>(`${BASE}/${ref}/en_us/data/${ref}-en_us.json`)
  if (!Array.isArray(json)) throw new LorCardsError(`Riot Data Dragon returned no cards for ${ref}`)
  const wanted = query?.trim().toLowerCase()
  const list = json
    .filter((card) => card.name && (!wanted || card.name.toLowerCase().includes(wanted)))
    .map((card) => ({
      id: card.cardCode ?? "unknown",
      name: card.name as string,
      cost: typeof card.cost === "number" ? `${card.cost} mana` : "no cost",
      type: card.type ?? "unknown",
      rarity: card.rarity ?? "none",
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new LorCardsError(`No Legends of Runeterra cards match "${query}"`)
  return { set: chosen.name ?? ref, list: list.slice(0, limit) }
}

export function formatCards(set: string, list: LorCard[]): string {
  const lines = list.map((card, index) => {
    return `${index + 1}. ${card.name} — ${card.cost} — ${card.type} — ${card.rarity} — card ${card.id}`
  })
  return `# Legends of Runeterra cards: ${set}\n\n${lines.join("\n")}`
}
