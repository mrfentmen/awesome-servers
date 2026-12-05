const API = "https://valorant-api.com/v1"

const H = {
  "User-Agent": "mrfentmen-valorant-api-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class ValorantError extends Error {}

interface Envelope<T> {
  status?: number
  data?: T
}

interface RawAgent {
  displayName?: string
  role?: { displayName?: string }
  isPlayableCharacter?: boolean
}

interface RawMap {
  displayName?: string
}

interface RawWeapon {
  displayName?: string
  shopData?: { cost?: number }
}

interface RawTierSet {
  tiers?: { tierName?: string; divisionName?: string }[]
}

async function get<T>(path: string): Promise<T> {
  try {
    const response = await fetch(`${API}${path}`, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new ValorantError(`valorant-api.com answered ${response.status}`)
    const json = (await response.json()) as Envelope<T>
    if (json.data === undefined) throw new ValorantError(`valorant-api.com returned no data for ${path}`)
    return json.data
  } catch (error) {
    if (error instanceof ValorantError) throw error
    throw new ValorantError(`valorant-api.com unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function agents(): Promise<string[]> {
  const data = await get<RawAgent[]>("/agents?isPlayableCharacter=true")
  return data
    .filter((agent) => agent.isPlayableCharacter && agent.displayName)
    .map((agent) => `${agent.displayName} — ${agent.role?.displayName ?? "no role"}`)
    .sort()
}

export function formatAgents(list: string[]): string {
  return `# Valorant agents\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`
}

export async function maps(): Promise<string[]> {
  const data = await get<RawMap[]>("/maps")
  return data
    .filter((map) => map.displayName)
    .map((map) => map.displayName as string)
    .sort()
}

export function formatMaps(list: string[]): string {
  return `# Valorant maps\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`
}

export async function weapons(): Promise<string[]> {
  const data = await get<RawWeapon[]>("/weapons")
  return data
    .filter((weapon) => weapon.displayName)
    .map((weapon) => {
      const cost = weapon.shopData?.cost
      return `${weapon.displayName} — ${typeof cost === "number" && cost > 0 ? `${cost} credits` : "not sold"}`
    })
    .sort()
}

export function formatWeapons(list: string[]): string {
  return `# Valorant weapons\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`
}

export async function ranks(): Promise<string[]> {
  const data = await get<RawTierSet[]>("/competitivetiers")
  const latest = data[data.length - 1]
  const tiers = latest?.tiers ?? []
  if (tiers.length === 0) throw new ValorantError("valorant-api.com returned no competitive tiers")
  return tiers
    .filter((tier) => tier.tierName && !/^unused\d*$/i.test(tier.tierName))
    .map((tier) => tier.tierName as string)
}

export function formatRanks(list: string[]): string {
  return `# Valorant ranks\n\n${list.map((line, index) => `${index + 1}. ${line}`).join("\n")}`
}
