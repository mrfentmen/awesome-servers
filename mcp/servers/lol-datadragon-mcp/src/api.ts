const DD = "https://ddragon.leagueoflegends.com"

const H = {
  "User-Agent": "mrfentmen-lol-datadragon-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class LoLDataError extends Error {}

interface ChampionFile {
  data?: Record<string, { name?: string; title?: string; tags?: string[] }>
}

interface ItemFile {
  data?: Record<string, { name?: string; gold?: { total?: number } }>
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new LoLDataError(`Data Dragon answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof LoLDataError) throw error
    throw new LoLDataError(`Data Dragon unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function latestVersion(): Promise<string> {
  const versions = await get<string[]>(`${DD}/api/versions.json`)
  const version = versions[0]
  if (!version) throw new LoLDataError("Data Dragon returned no versions")
  return version
}

export async function champions(): Promise<{ version: string; list: string[] }> {
  const version = await latestVersion()
  const file = await get<ChampionFile>(`${DD}/cdn/${version}/data/en_US/champion.json`)
  const list = Object.values(file.data ?? {})
    .filter((champion) => champion.name)
    .map((champion) => {
      const tags = champion.tags?.length ? ` — ${champion.tags.join(", ")}` : ""
      return `${champion.name}${champion.title ? ` (${champion.title})` : ""}${tags}`
    })
    .sort()
  if (list.length === 0) throw new LoLDataError("Data Dragon returned no champions")
  return { version, list }
}

export function formatChampions(version: string, list: string[]): string {
  return `# LoL champions (${version})\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`
}

export async function items(): Promise<{ version: string; list: string[] }> {
  const version = await latestVersion()
  const file = await get<ItemFile>(`${DD}/cdn/${version}/data/en_US/item.json`)
  const list = Object.values(file.data ?? {})
    .filter((item) => item.name)
    .map((item) => `${item.name} — ${item.gold?.total ?? "unknown"} gold`)
    .sort()
  if (list.length === 0) throw new LoLDataError("Data Dragon returned no items")
  return { version, list }
}

export function formatItems(version: string, list: string[]): string {
  return `# LoL items (${version})\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`
}
