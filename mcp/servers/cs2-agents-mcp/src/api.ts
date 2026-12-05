const API = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/agents.json"

export class Cs2AgentsError extends Error {}

interface RawAgent {
  id?: string
  name?: string
  description?: string
  rarity?: { name?: string } | null
  team?: { name?: string } | null
}

export interface Agent {
  id: string
  name: string
  rarity: string
  team: string
}

export async function agents(limit: number): Promise<Agent[]> {
  let json: RawAgent[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw new Cs2AgentsError(`ByMykel answered ${response.status}`)
    json = (await response.json()) as RawAgent[]
  } catch (error) {
    if (error instanceof Cs2AgentsError) throw error
    throw new Cs2AgentsError(`ByMykel unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new Cs2AgentsError("ByMykel returned no agents")
  const list = json
    .filter((agent) => agent.name)
    .map((agent) => ({
      id: agent.id ?? "unknown",
      name: agent.name as string,
      rarity: agent.rarity?.name ?? "unknown",
      team: agent.team?.name ?? "no team",
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new Cs2AgentsError("ByMykel returned no agents")
  return list.slice(0, limit)
}

export function formatAgents(list: Agent[]): string {
  const lines = list.map((agent, index) => `${index + 1}. ${agent.name} — ${agent.rarity} — ${agent.team}`)
  return `# CS2 agents\n\n${lines.join("\n")}`
}
