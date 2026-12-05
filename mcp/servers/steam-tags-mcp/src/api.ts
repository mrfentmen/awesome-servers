const API = "https://store.steampowered.com/tagdata/populartags/english"

export class SteamTagsError extends Error {}

interface RawTag {
  tagid?: number
  name?: string
}

export interface SteamTag {
  id: string
  name: string
}

export async function tags(query: string | undefined, limit: number): Promise<SteamTag[]> {
  let json: RawTag[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new SteamTagsError(`Steam answered ${response.status}`)
    json = (await response.json()) as RawTag[]
  } catch (error) {
    if (error instanceof SteamTagsError) throw error
    throw new SteamTagsError(`Steam unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new SteamTagsError("Steam returned no tags")
  const wanted = query?.trim().toLowerCase()
  const list = json
    .filter((tag) => tag.name && (!wanted || tag.name.toLowerCase().includes(wanted)))
    .map((tag) => ({ id: String(tag.tagid ?? "unknown"), name: tag.name as string }))
  if (list.length === 0) throw new SteamTagsError(`No Steam tags match "${query}"`)
  return list.slice(0, limit)
}

export function formatTags(query: string | undefined, list: SteamTag[]): string {
  const lines = list.map((tag, index) => `${index + 1}. ${tag.name} — tag ${tag.id}`)
  return `# Steam store tags${query ? `: ${query}` : ""}\n\n${lines.join("\n")}`
}
