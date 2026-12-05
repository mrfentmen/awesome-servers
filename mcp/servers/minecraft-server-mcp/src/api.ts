const API = "https://api.mcsrvstat.us/3"

const H = {
  "User-Agent": "mrfentmen-minecraft-server-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class MinecraftServerError extends Error {}

interface RawStatus {
  ip?: string
  port?: number
  online?: boolean
  hostname?: string
  version?: string
  software?: string
  motd?: { clean?: string[] }
  players?: { online?: number; max?: number; list?: { name?: string }[] }
}

export interface ServerStatus {
  host: string
  online: boolean
  version: string
  software: string
  players: string
  names: string[]
  motd: string
}

export async function status(host: string): Promise<ServerStatus> {
  const wanted = host.trim()
  if (!/^[A-Za-z0-9.-]{1,253}(:\d{1,5})?$/.test(wanted)) {
    throw new MinecraftServerError(`not a server address: ${host}`)
  }
  let json: RawStatus
  try {
    const response = await fetch(`${API}/${encodeURIComponent(wanted)}`, {
      headers: H,
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) throw new MinecraftServerError(`mcsrvstat answered ${response.status}`)
    json = (await response.json()) as RawStatus
  } catch (error) {
    if (error instanceof MinecraftServerError) throw error
    throw new MinecraftServerError(`mcsrvstat unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const note = (json.motd?.clean ?? []).join(" ").replace(/\s+/g, " ").trim()
  return {
    host: wanted,
    online: json.online === true,
    version: json.version ?? "unknown",
    software: json.software ?? "unknown",
    players: `${json.players?.online ?? 0} / ${json.players?.max ?? 0}`,
    names: (json.players?.list ?? []).map((player) => player.name ?? "").filter(Boolean).slice(0, 10),
    motd: note.slice(0, 200),
  }
}

export function formatStatus(find: ServerStatus): string {
  return [
    `# ${find.host}`,
    "",
    `- Status: ${find.online ? "online" : "offline"}`,
    `- Players: ${find.players}`,
    `- Version: ${find.version}`,
    `- Software: ${find.software}`,
    find.motd ? `- MOTD: ${find.motd}` : "",
    find.names.length > 0 ? `- Online: ${find.names.join(", ")}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n")
}
