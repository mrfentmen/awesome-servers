const API = "https://api.guildwars2.com/v2"

export class Gw2Error extends Error {}

interface RawItem {
  id?: number
  name?: string
  type?: string
  rarity?: string
  level?: number
  description?: string
  icon?: string
  flags?: string[]
  chat_link?: string
}

interface RawBuild {
  id?: number
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (response.status === 404) throw new Gw2Error("Guild Wars 2 API has no entry for that id")
    if (!response.ok) throw new Gw2Error(`Guild Wars 2 API answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof Gw2Error) throw error
    throw new Gw2Error(`Guild Wars 2 API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function strip(text: string | undefined): string {
  if (!text) return "none"
  return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400) || "none"
}

export async function item(id: number): Promise<string> {
  if (!Number.isInteger(id) || id <= 0) throw new Gw2Error("Item id must be a positive whole number")
  const json = await get<RawItem>(`${API}/items/${id}`)
  return [
    `# ${json.name ?? "Unknown item"}`,
    "",
    `- Id: ${json.id ?? id}`,
    `- Type: ${json.type ?? "unknown"}`,
    `- Rarity: ${json.rarity ?? "unknown"}`,
    `- Level: ${json.level ?? "none"}`,
    `- Binding: ${(json.flags ?? []).join(", ") || "none"}`,
    `- Description: ${strip(json.description)}`,
    `- Icon: ${json.icon ?? "none"}`,
  ].join("\n")
}

export async function build(): Promise<string> {
  const json = await get<RawBuild>(`${API}/build`)
  if (!json.id) throw new Gw2Error("Guild Wars 2 API returned no build id")
  return [`# Guild Wars 2 build`, "", `- Build: ${json.id}`].join("\n")
}
