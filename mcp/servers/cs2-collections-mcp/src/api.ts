const API = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/collections.json"

export class Cs2CollectionsError extends Error {}

interface RawCollection {
  id?: string
  name?: string
  contains?: { name?: string }[]
  contains_rare?: { name?: string }[]
}

export interface Collection {
  id: string
  name: string
  count: string
  samples: string
}

export async function collections(limit: number): Promise<Collection[]> {
  let json: RawCollection[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new Cs2CollectionsError(`ByMykel answered ${response.status}`)
    json = (await response.json()) as RawCollection[]
  } catch (error) {
    if (error instanceof Cs2CollectionsError) throw error
    throw new Cs2CollectionsError(`ByMykel unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new Cs2CollectionsError("ByMykel returned no collections")
  const list = json
    .filter((collection) => collection.name)
    .map((collection) => {
      const all = [...(collection.contains ?? []), ...(collection.contains_rare ?? [])]
      return {
        id: collection.id ?? "unknown",
        name: collection.name as string,
        count: `${all.length} items`,
        samples: all
          .map((item) => item.name ?? "")
          .filter(Boolean)
          .slice(0, 3)
          .join(", "),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new Cs2CollectionsError("ByMykel returned no collections")
  return list.slice(0, limit)
}

export function formatCollections(list: Collection[]): string {
  const lines = list.map((collection, index) => {
    const samples = collection.samples ? ` — e.g. ${collection.samples}` : ""
    return `${index + 1}. ${collection.name} — ${collection.count}${samples}`
  })
  return `# CS2 collections\n\n${lines.join("\n")}`
}
