const PRICES = "https://prices.runescape.wiki/api/v1/osrs/latest"
const HISCORES = "https://secure.runescape.com/m=hiscore_oldschool/index_lite.ws"

const H = {
  "User-Agent": "mrfentmen-osrs-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class OsrsError extends Error {}

interface RawPrices {
  data?: Record<string, { high?: number; low?: number; highTime?: number; lowTime?: number }>
}

export interface Price {
  id: string
  high: string
  low: string
  highTime: string
  lowTime: string
}

function when(seconds: number | undefined): string {
  if (typeof seconds !== "number" || seconds <= 0) return "never"
  return new Date(seconds * 1000).toISOString().slice(0, 16).replace("T", " ")
}

export async function prices(ids: string[]): Promise<Price[]> {
  const wanted = ids.map((id) => id.trim()).filter(Boolean)
  if (wanted.length === 0) throw new OsrsError("give at least one item id")
  for (const id of wanted) {
    if (!/^\d+$/.test(id)) throw new OsrsError(`not an item id: ${id}`)
  }
  let json: RawPrices
  try {
    const url = new URL(PRICES)
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new OsrsError(`OSRS prices answered ${response.status}`)
    json = (await response.json()) as RawPrices
  } catch (error) {
    if (error instanceof OsrsError) throw error
    throw new OsrsError(`OSRS prices unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const data = json.data ?? {}
  return wanted.map((id) => {
    const item = data[id]
    return {
      id,
      high: typeof item?.high === "number" ? String(item.high) : "no buy price",
      low: typeof item?.low === "number" ? String(item.low) : "no sell price",
      highTime: when(item?.highTime),
      lowTime: when(item?.lowTime),
    }
  })
}

export function formatPrices(list: Price[]): string {
  const lines = list.map((item) => {
    return `Item ${item.id} — high: ${item.high}, low: ${item.low} — high last: ${item.highTime}, low last: ${item.lowTime}`
  })
  return `# OSRS Grand Exchange prices\n\n${lines.join("\n")}`
}

export interface Hiscore {
  player: string
  rank: string
  level: string
  xp: string
}

export async function hiscore(player: string): Promise<Hiscore> {
  const wanted = player.trim()
  if (!/^[A-Za-z0-9 _-]{1,12}$/.test(wanted)) throw new OsrsError(`not an OSRS name: ${player}`)
  let text: string
  try {
    const response = await fetch(`${HISCORES}?player=${encodeURIComponent(wanted)}`, {
      headers: { ...H, Accept: "text/plain" },
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) throw new OsrsError(`OSRS hiscores answered ${response.status}`)
    text = await response.text()
  } catch (error) {
    if (error instanceof OsrsError) throw error
    throw new OsrsError(`OSRS hiscores unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const first = text.split("\n")[0]?.trim()
  const parts = first?.split(",") ?? []
  if (parts.length < 3) throw new OsrsError(`OSRS has no hiscore for ${wanted}`)
  return { player: wanted, rank: parts[0], level: parts[1], xp: parts[2] }
}

export function formatHiscore(find: Hiscore): string {
  const counts = (value: string) => new Intl.NumberFormat("en-US").format(Number(value))
  return [
    `# ${find.player} — Old School RuneScape`,
    "",
    `- Overall: rank ${counts(find.rank)}, level ${counts(find.level)}, xp ${counts(find.xp)}`,
    `- https://secure.runescape.com/m=hiscore_oldschool/hiscorepersonal?user1=${encodeURIComponent(find.player)}`,
  ].join("\n")
}
