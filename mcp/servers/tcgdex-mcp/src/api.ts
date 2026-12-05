const API = "https://api.tcgdex.net/v2/en"

export class DeckError extends Error {}

interface RawSet {
  id?: string
  name?: string
  cardCount?: { total?: number; official?: number }
}

interface RawCardBrief {
  id?: string
  localId?: string
  name?: string
  image?: string | null
}

interface RawSetDetail extends RawSet {
  cards?: RawCardBrief[]
  releaseDate?: string
  serie?: { name?: string }
}

interface RawCard extends RawCardBrief {
  category?: string
  rarity?: string
  illustrator?: string
  set?: { id?: string; name?: string }
  types?: string[]
  hp?: number
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (response.status === 404) throw new DeckError("TCGdex has no entry for that id")
    if (!response.ok) throw new DeckError(`TCGdex answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof DeckError) throw error
    throw new DeckError(`TCGdex unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function sets(query: string, limit: number): Promise<string> {
  const list = await get<RawSet[]>(`${API}/sets`)
  const needle = query.trim().toLowerCase()
  const matches = list
    .filter((item) => item.name && (needle === "" || item.name.toLowerCase().includes(needle)))
    .slice(0, limit)
  if (matches.length === 0) throw new DeckError(`No TCGdex set matches "${query}"`)
  return [
    `# TCGdex sets`,
    "",
    `- Query: ${query.trim() || "all sets"}`,
    `- Showing: ${matches.length} of ${list.length}`,
    "",
    ...matches.map((item, index) => `${index + 1}. ${item.name} (${item.id}) — ${item.cardCount?.total ?? "?"} cards`),
  ].join("\n")
}

export async function set(id: string): Promise<string> {
  const json = await get<RawSetDetail>(`${API}/sets/${encodeURIComponent(id.trim())}`)
  if (!json.name) throw new DeckError(`TCGdex has no set "${id}"`)
  const cards = (json.cards ?? []).slice(0, 15)
  return [
    `# ${json.name}`,
    "",
    `- Id: ${json.id ?? id}`,
    `- Serie: ${json.serie?.name ?? "unknown"}`,
    `- Released: ${json.releaseDate ?? "unknown"}`,
    `- Cards: ${json.cardCount?.total ?? "?"} (${json.cardCount?.official ?? "?"} official)`,
    "",
    ...cards.map((card, index) => `${index + 1}. ${card.name ?? "unknown"} (${card.id ?? "?"})`),
  ].join("\n")
}

export async function card(id: string): Promise<string> {
  const json = await get<RawCard>(`${API}/cards/${encodeURIComponent(id.trim())}`)
  if (!json.name) throw new DeckError(`TCGdex has no card "${id}"`)
  return [
    `# ${json.name}`,
    "",
    `- Id: ${json.id ?? id}`,
    `- Set: ${json.set?.name ?? "unknown"}`,
    `- Number: ${json.localId ?? "unknown"}`,
    `- Category: ${json.category ?? "unknown"}`,
    `- Rarity: ${json.rarity ?? "unknown"}`,
    `- HP: ${json.hp ?? "none"}`,
    `- Types: ${(json.types ?? []).join(", ") || "none"}`,
    `- Illustrator: ${json.illustrator ?? "unknown"}`,
    `- Image: ${json.image ?? "none"}`,
  ].join("\n")
}
