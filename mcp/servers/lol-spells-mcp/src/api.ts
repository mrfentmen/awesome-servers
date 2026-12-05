const API = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/summoner-spells.json"

export class LolSpellsError extends Error {}

interface RawSpell {
  id?: number
  name?: string
  description?: string | null
  cooldown?: number | number[] | null
  gameModes?: string[] | null
}

export interface Spell {
  id: string
  name: string
  cooldown: string
  text: string
}

function clean(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/@[^@]+@/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function cooldown(value: RawSpell["cooldown"]): string {
  if (typeof value === "number" && value > 0) return `${value} s`
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "number" && item > 0)
    if (typeof first === "number") return `${first} s`
  }
  return "no cooldown"
}

export async function spells(query: string | undefined, limit: number): Promise<Spell[]> {
  let json: RawSpell[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw new LolSpellsError(`Community Dragon answered ${response.status}`)
    json = (await response.json()) as RawSpell[]
  } catch (error) {
    if (error instanceof LolSpellsError) throw error
    throw new LolSpellsError(`Community Dragon unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new LolSpellsError("Community Dragon returned no spells")
  const wanted = query?.trim().toLowerCase()
  const list = json
    .filter((spell) => spell.name && (!wanted || spell.name.toLowerCase().includes(wanted)))
    .map((spell) => ({
      id: String(spell.id ?? "unknown"),
      name: spell.name as string,
      cooldown: cooldown(spell.cooldown),
      text: clean(spell.description).slice(0, 240),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new LolSpellsError(`No League spells match "${query}"`)
  return list.slice(0, limit)
}

export function formatSpells(query: string | undefined, list: Spell[]): string {
  const lines = list.map((spell, index) => {
    return `${index + 1}. ${spell.name} (${spell.id}) — ${spell.cooldown}${spell.text ? ` — ${spell.text}` : ""}`
  })
  return `# League of Legends summoner spells${query ? `: ${query}` : ""}\n\n${lines.join("\n")}`
}
