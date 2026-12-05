const API = "https://www.protondb.com/api/v1/reports/summaries"

const H = {
  "User-Agent": "mrfentmen-protondb-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class ProtonDbError extends Error {}

interface RawReport {
  bestReportedTier?: string
  confidence?: string
  score?: number
  tier?: string
  total?: number
  trendingTier?: string
}

export interface Compatibility {
  appid: string
  tier: string
  best: string
  confidence: string
  trending: string
  reports: string
}

export function normaliseAppId(value: string): string {
  const trimmed = value.trim()
  const fromUrl = trimmed.match(/(?:store\.steampowered\.com\/app)\/(\d+)/)
  const id = fromUrl ? fromUrl[1] : trimmed
  if (!/^\d+$/.test(id)) throw new ProtonDbError(`not a Steam app id: ${value}`)
  return id
}

export async function compatibility(appid: string): Promise<Compatibility> {
  let json: RawReport
  try {
    const response = await fetch(`${API}/${appid}.json`, { headers: H, signal: AbortSignal.timeout(20000) })
    if (response.status === 404) throw new ProtonDbError(`ProtonDB has no reports for app ${appid}`)
    if (!response.ok) throw new ProtonDbError(`ProtonDB answered ${response.status}`)
    json = (await response.json()) as RawReport
  } catch (error) {
    if (error instanceof ProtonDbError) throw error
    throw new ProtonDbError(`ProtonDB unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!json.tier) throw new ProtonDbError(`ProtonDB has no summary for app ${appid}`)
  return {
    appid,
    tier: json.tier,
    best: json.bestReportedTier ?? "unknown",
    confidence: json.confidence ?? "unknown",
    trending: json.trendingTier ?? "unknown",
    reports: new Intl.NumberFormat("en-US").format(json.total ?? 0),
  }
}

export function formatCompatibility(find: Compatibility): string {
  return [
    `# ProtonDB: app ${find.appid}`,
    "",
    `- Tier: ${find.tier}`,
    `- Best reported: ${find.best}`,
    `- Trending: ${find.trending}`,
    `- Confidence: ${find.confidence}`,
    `- Reports: ${find.reports}`,
    `- https://www.protondb.com/app/${find.appid}`,
  ].join("\n")
}
