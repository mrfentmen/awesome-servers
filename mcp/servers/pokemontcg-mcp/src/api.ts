const API = "https://api.pokemontcg.io/v2"

export class TcgError extends Error {}

interface RawCard {
  id?: string
  name?: string
  supertype?: string
  subtypes?: string[]
  hp?: string
  types?: string[]
  rarity?: string
  number?: string
  set?: { name?: string; releaseDate?: string }
  images?: { small?: string; large?: string }
}

interface RawList {
  data?: RawCard[]
  totalCount?: number
}

async function once<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(25000) })
    if (response.status === 404) throw new TcgError("Pokémon TCG API has no match for that request")
    if (response.status === 400) throw new TcgError("Pokémon TCG API rejected the query; check the syntax")
    if (!response.ok) throw new TcgError(`Pokémon TCG API answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof TcgError) throw error
    throw new TcgError(`Pokémon TCG API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

async function get<T>(url: string): Promise<T> {
  try {
    return await once<T>(url)
  } catch (error) {
    if (error instanceof TcgError && /answered 5\d\d/.test(error.message)) return await once<T>(url)
    throw error
  }
}

export function formatCard(card: RawCard): string {
  return [
    `# ${card.name ?? "Unknown card"}`,
    "",
    `- Id: ${card.id ?? "unknown"}`,
    `- Set: ${card.set?.name ?? "unknown"}${card.set?.releaseDate ? ` (${card.set.releaseDate})` : ""}`,
    `- Number: ${card.number ?? "unknown"}`,
    `- Rarity: ${card.rarity ?? "unknown"}`,
    `- Supertype: ${card.supertype ?? "unknown"}${card.subtypes?.length ? ` (${card.subtypes.join(", ")})` : ""}`,
    `- HP: ${card.hp ?? "none"}`,
    `- Types: ${(card.types ?? []).join(", ") || "none"}`,
    `- Image: ${card.images?.small ?? "none"}`,
  ].join("\n")
}

export async function search(query: string, limit: number): Promise<string> {
  const clean = query.trim()
  if (!clean) throw new TcgError("Query cannot be empty; try name:pikachu")
  const url = `${API}/cards?q=${encodeURIComponent(clean)}&pageSize=${limit}`
  const json = await get<RawList>(url)
  const cards = json.data ?? []
  if (cards.length === 0) throw new TcgError(`No cards match "${clean}"`)
  return [
    `# Pokémon TCG search: ${clean}`,
    "",
    `- Matches: ${json.totalCount ?? cards.length} (showing ${cards.length})`,
    "",
    ...cards.map(formatCard),
  ].join("\n\n")
}

export async function card(id: string): Promise<string> {
  const json = await get<{ data?: RawCard }>(`${API}/cards/${encodeURIComponent(id.trim())}`)
  if (!json.data?.name) throw new TcgError(`No card matches id "${id}"`)
  return formatCard(json.data)
}
