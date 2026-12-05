const API = "https://db.ygoprodeck.com/api/v7/cardinfo.php"

const H = { "User-Agent": "mrfentmen-yugioh-cards-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)" }

export class YugiohCardsError extends Error {}

interface RawCard {
  id?: number
  name?: string
  humanReadableCardType?: string
  race?: string
  attribute?: string
  level?: number
  atk?: number
  def?: number
}

interface RawResponse {
  data?: RawCard[]
  error?: string
}

export interface YugiohCard {
  id: string
  name: string
  type: string
  race: string
  stats: string
}

export async function cards(query: string | undefined, limit: number): Promise<YugiohCard[]> {
  // YGOPRODeck rejects num without offset, and fname must be used on its own.
  const params = new URLSearchParams()
  if (query?.trim()) params.set("fname", query.trim())
  else {
    params.set("num", String(limit))
    params.set("offset", "0")
  }
  let json: RawResponse
  try {
    const response = await fetch(`${API}?${params}`, { headers: H, signal: AbortSignal.timeout(25000) })
    // YGOPRODeck answers 400 when nothing matches the name filter.
    if (response.status === 400) {
      throw new YugiohCardsError(query ? `No Yu-Gi-Oh! cards match "${query}"` : "YGOPRODeck rejected the request")
    }
    if (!response.ok) throw new YugiohCardsError(`YGOPRODeck answered ${response.status}`)
    json = (await response.json()) as RawResponse
  } catch (error) {
    if (error instanceof YugiohCardsError) throw error
    throw new YugiohCardsError(`YGOPRODeck unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json.data) || json.data.length === 0) {
    throw new YugiohCardsError(query ? `No Yu-Gi-Oh! cards match "${query}"` : "YGOPRODeck returned no cards")
  }
  return json.data.slice(0, limit).map((card) => {
    const stats = [
      typeof card.level === "number" ? `level ${card.level}` : "",
      typeof card.atk === "number" ? `${card.atk} ATK` : "",
      typeof card.def === "number" ? `${card.def} DEF` : "",
    ]
      .filter(Boolean)
      .join(", ")
    return {
      id: String(card.id ?? "unknown"),
      name: card.name ?? "unknown",
      type: card.humanReadableCardType ?? "unknown",
      race: card.race ?? card.attribute ?? "unknown",
      stats,
    }
  })
}

export function formatCards(query: string | undefined, list: YugiohCard[]): string {
  const lines = list.map((card, index) => {
    const stats = card.stats ? ` — ${card.stats}` : ""
    return `${index + 1}. ${card.name} (${card.id}) — ${card.type} — ${card.race}${stats}`
  })
  return `# Yu-Gi-Oh! cards${query ? `: ${query}` : ""}\n\n${lines.join("\n")}`
}
