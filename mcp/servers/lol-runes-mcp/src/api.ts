const API = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perks.json"

export class LolRunesError extends Error {}

interface RawPerk {
  id?: number
  name?: string
  tooltip?: string | null
  shortDesc?: string | null
  iconPath?: string | null
}

export interface Rune {
  id: string
  name: string
  text: string
}

function clean(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/@[^@]+@/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export async function runes(query: string | undefined, limit: number): Promise<Rune[]> {
  let json: RawPerk[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new LolRunesError(`Community Dragon answered ${response.status}`)
    json = (await response.json()) as RawPerk[]
  } catch (error) {
    if (error instanceof LolRunesError) throw error
    throw new LolRunesError(`Community Dragon unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new LolRunesError("Community Dragon returned no runes")
  const wanted = query?.trim().toLowerCase()
  const list = json
    .filter((perk) => perk.name && (!wanted || perk.name.toLowerCase().includes(wanted)))
    .map((perk) => ({
      id: String(perk.id ?? "unknown"),
      name: perk.name as string,
      text: clean(perk.shortDesc ?? perk.tooltip).slice(0, 240),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new LolRunesError(`No League runes match "${query}"`)
  return list.slice(0, limit)
}

export function formatRunes(query: string | undefined, list: Rune[]): string {
  const lines = list.map((rune, index) => `${index + 1}. ${rune.name} (${rune.id})${rune.text ? ` — ${rune.text}` : ""}`)
  return `# League of Legends runes${query ? `: ${query}` : ""}\n\n${lines.join("\n")}`
}
