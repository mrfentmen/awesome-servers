const API = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/music_kits.json"

export class Cs2MusicKitsError extends Error {}

interface RawKit {
  id?: string
  name?: string
  rarity?: { name?: string } | null
  stattrak?: boolean | null
}

export interface MusicKit {
  id: string
  name: string
  rarity: string
  statTrak: string
}

export async function musicKits(limit: number): Promise<MusicKit[]> {
  let json: RawKit[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw new Cs2MusicKitsError(`ByMykel answered ${response.status}`)
    json = (await response.json()) as RawKit[]
  } catch (error) {
    if (error instanceof Cs2MusicKitsError) throw error
    throw new Cs2MusicKitsError(`ByMykel unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new Cs2MusicKitsError("ByMykel returned no music kits")
  const list = json
    .filter((kit) => kit.name)
    .map((kit) => ({
      id: kit.id ?? "unknown",
      name: kit.name as string,
      rarity: kit.rarity?.name ?? "unknown",
      statTrak: kit.stattrak === true ? "StatTrak available" : "no StatTrak",
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new Cs2MusicKitsError("ByMykel returned no music kits")
  return list.slice(0, limit)
}

export function formatMusicKits(list: MusicKit[]): string {
  const lines = list.map((kit, index) => `${index + 1}. ${kit.name} — ${kit.rarity} — ${kit.statTrak}`)
  return `# CS2 music kits\n\n${lines.join("\n")}`
}
