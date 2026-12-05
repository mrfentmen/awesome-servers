const API = "https://esi.evetech.net/latest/status/"

const H = {
  "User-Agent": "mrfentmen-eve-status-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class EveStatusError extends Error {}

interface RawStatus {
  players?: number
  server_version?: string
  start_time?: string
  vip?: boolean
}

export interface Status {
  players: number
  version: string
  since: string
  vip: boolean
}

export async function status(): Promise<Status> {
  let json: RawStatus
  try {
    const response = await fetch(API, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new EveStatusError(`EVE ESI answered ${response.status}`)
    json = (await response.json()) as RawStatus
  } catch (error) {
    if (error instanceof EveStatusError) throw error
    throw new EveStatusError(`EVE ESI unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (typeof json.players !== "number") throw new EveStatusError("EVE ESI returned no player count")
  return {
    players: json.players,
    version: json.server_version ?? "unknown",
    since: (json.start_time ?? "unknown").slice(0, 16).replace("T", " "),
    vip: json.vip === true,
  }
}

export function formatStatus(find: Status): string {
  return [
    `# EVE Online: Tranquility`,
    "",
    `- Players online: ${new Intl.NumberFormat("en-US").format(find.players)}`,
    `- Server version: ${find.version}`,
    `- Up since: ${find.since} UTC`,
    `- VIP: ${find.vip ? "yes" : "no"}`,
  ].join("\n")
}
