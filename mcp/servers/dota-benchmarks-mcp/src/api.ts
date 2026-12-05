const API = "https://api.opendota.com/api"

const H = {
  "User-Agent": "mrfentmen-dota-benchmarks-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class DotaBenchmarksError extends Error {}

interface RawHero {
  id?: number
  localized_name?: string
}

interface RawMetric {
  hero_id?: number
  value?: number
}

interface RawBenchmarks {
  result?: {
    gold_per_min?: RawMetric[]
    xp_per_min?: RawMetric[]
    kills_per_min?: RawMetric[]
    last_hits_per_min?: RawMetric[]
    hero_damage_per_min?: RawMetric[]
    hero_healing_per_min?: RawMetric[]
  }
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new DotaBenchmarksError(`OpenDota answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof DotaBenchmarksError) throw error
    throw new DotaBenchmarksError(`OpenDota unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export interface Benchmarks {
  hero: string
  rows: string[]
}

function top(values: RawMetric[] | undefined): string {
  const best = (values ?? []).map((row) => row.value ?? 0).filter((value) => value > 0).sort((a, b) => b - a)[0]
  return typeof best === "number" && best > 0 ? String(Math.round(best * 10) / 10) : "unknown"
}

export async function benchmarks(heroId: string): Promise<Benchmarks> {
  if (!/^\d+$/.test(heroId.trim())) throw new DotaBenchmarksError(`not a Dota hero id: ${heroId}`)
  const id = heroId.trim()
  const [raw, heroes] = await Promise.all([
    get<RawBenchmarks>(`${API}/benchmarks?hero_id=${id}`),
    get<RawHero[]>(`${API}/heroStats`),
  ])
  const name = (heroes ?? []).find((hero) => hero.id === Number(id))?.localized_name ?? `hero ${id}`
  // OpenDota nests the metrics under result.
  const rows = [
    `- Gold per min: ${top(raw.result?.gold_per_min)}`,
    `- XP per min: ${top(raw.result?.xp_per_min)}`,
    `- Kills per min: ${top(raw.result?.kills_per_min)}`,
    `- Last hits per min: ${top(raw.result?.last_hits_per_min)}`,
    `- Hero damage per min: ${top(raw.result?.hero_damage_per_min)}`,
    `- Hero healing per min: ${top(raw.result?.hero_healing_per_min)}`,
  ]
  return { hero: name, rows }
}

export function formatBenchmarks(find: Benchmarks): string {
  return [`# Pro benchmarks for ${find.hero}`, "", ...find.rows].join("\n")
}
