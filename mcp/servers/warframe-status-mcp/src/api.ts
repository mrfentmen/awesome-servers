const API = "https://api.warframestat.us/pc"

const H = {
  "User-Agent": "mrfentmen-warframe-status-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class WarframeError extends Error {}

interface RawFissure {
  id?: string
  activation?: string
  expiry?: string
  node?: string
  missionType?: string
  enemy?: string
  tier?: string
  isHard?: boolean
}

export interface Fissure {
  tier: string
  node: string
  mission: string
  enemy: string
  ends: string
  hard: boolean
}

async function get<T>(url: URL): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new WarframeError(`warframe status answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof WarframeError) throw error
    throw new WarframeError(`warframe status unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function when(value: string | undefined): string {
  if (!value) return "unknown"
  return value.slice(0, 16).replace("T", " ")
}

export async function fissures(tier: string | undefined): Promise<Fissure[]> {
  const url = new URL(`${API}/fissures`)
  const json = await get<RawFissure[]>(url)
  if (!Array.isArray(json)) throw new WarframeError("warframe status returned no fissures")
  const wanted = tier?.trim().toLowerCase()
  const list = json
    .filter((item) => item.node && item.tier)
    .map((item) => ({
      tier: item.tier as string,
      node: item.node as string,
      mission: item.missionType ?? "unknown",
      enemy: item.enemy ?? "unknown",
      ends: when(item.expiry),
      hard: item.isHard === true,
    }))
    .filter((item) => !wanted || item.tier.toLowerCase() === wanted)
    .sort((a, b) => a.ends.localeCompare(b.ends))
  if (list.length === 0) {
    throw new WarframeError(`No fissures right now${tier ? ` for ${tier}` : ""}`)
  }
  return list
}

export function formatFissures(tier: string | undefined, list: Fissure[]): string {
  const lines = list.map((item, index) => {
    const hard = item.hard ? ", steel path" : ""
    return `${index + 1}. ${item.tier} — ${item.mission} — ${item.node} — ${item.enemy} — ends ${item.ends}${hard}`
  })
  return `# Warframe fissures${tier ? ` (${tier})` : ""}\n\n${lines.join("\n")}`
}
