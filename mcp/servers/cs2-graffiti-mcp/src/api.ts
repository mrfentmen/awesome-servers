const API = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/graffiti.json"

export class Cs2GraffitiError extends Error {}

interface RawGraffiti {
  id?: string
  name?: string
  rarity?: { name?: string } | null
  type?: string | null
}

export interface Graffiti {
  id: string
  name: string
  rarity: string
  type: string
}

export async function graffiti(limit: number): Promise<Graffiti[]> {
  let json: RawGraffiti[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw new Cs2GraffitiError(`ByMykel answered ${response.status}`)
    json = (await response.json()) as RawGraffiti[]
  } catch (error) {
    if (error instanceof Cs2GraffitiError) throw error
    throw new Cs2GraffitiError(`ByMykel unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new Cs2GraffitiError("ByMykel returned no graffiti")
  const list = json
    .filter((item) => item.name)
    .map((item) => ({
      id: item.id ?? "unknown",
      name: item.name as string,
      rarity: item.rarity?.name ?? "unknown",
      type: item.type ?? "unknown",
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new Cs2GraffitiError("ByMykel returned no graffiti")
  return list.slice(0, limit)
}

export function formatGraffiti(list: Graffiti[]): string {
  const lines = list.map((item, index) => `${index + 1}. ${item.name} — ${item.rarity} — ${item.type}`)
  return `# CS2 graffiti\n\n${lines.join("\n")}`
}
