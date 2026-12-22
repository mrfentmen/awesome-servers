/**
 * Lottery results — keyless public data.
 *
 * Sources:
 *   US: New York State Open Data (Socrata)
 *     Powerball:     https://data.ny.gov/resource/d6yy-54nr.json
 *     Mega Millions: https://data.ny.gov/resource/5xaw-6ayf.json
 *   UK: National Lottery draw-history pages
 *     https://www.national-lottery.co.uk/results/:game/draw-history
 *     (the page embeds recent draws as JSON; this server extracts and parses it)
 */
const NY = "https://data.ny.gov/resource"
const UK = "https://www.national-lottery.co.uk/results"
const UA = "awesome-servers-mcp/1.0 (lottery-mcp)"
const MAX_TEXT = 18000

export class LotteryError extends Error {}

export type GameId = "powerball" | "mega-millions" | "uk-lotto" | "euromillions" | "thunderball" | "set-for-life"

interface GameDef {
  id: GameId
  name: string
  source: string
  pick: number
  special: number
  specialLabel: string
  dataset?: string
  slug?: string
}

const GAMES: GameDef[] = [
  { id: "powerball", name: "Powerball", source: "New York State Open Data", pick: 5, special: 1, specialLabel: "Powerball", dataset: "d6yy-54nr" },
  { id: "mega-millions", name: "Mega Millions", source: "New York State Open Data", pick: 5, special: 1, specialLabel: "Mega Ball", dataset: "5xaw-6ayf" },
  { id: "uk-lotto", name: "UK Lotto", source: "UK National Lottery", pick: 6, special: 1, specialLabel: "Bonus ball", slug: "lotto" },
  { id: "euromillions", name: "EuroMillions", source: "UK National Lottery", pick: 5, special: 2, specialLabel: "Lucky stars", slug: "euromillions" },
  { id: "thunderball", name: "Thunderball", source: "UK National Lottery", pick: 5, special: 1, specialLabel: "Thunderball", slug: "thunderball" },
  { id: "set-for-life", name: "Set for Life", source: "UK National Lottery", pick: 5, special: 1, specialLabel: "Life ball", slug: "set-for-life" },
]

interface Draw {
  date: string
  drawNumber?: string
  primary: number[]
  special: number[]
  additional?: { primary: number[]; special: number[] }
  multiplier?: string
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function parseGame(game: string): GameDef {
  const id = (game ?? "").trim().toLowerCase()
  const found = GAMES.find((g) => g.id === id)
  if (!found) throw new LotteryError(`unknown game "${game}"; use one of: ${GAMES.map((g) => g.id).join(", ")}`)
  return found
}

function parseDate(date: string, label = "date"): string {
  const value = date.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new LotteryError(`${label} must be YYYY-MM-DD`)
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new LotteryError(`${label} is not a real calendar day`)
  }
  return value
}

async function getText(url: string, label: string): Promise<string> {
  const hit = cache.get(url)
  if (typeof hit === "string") return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "text/html, application/json;q=0.9", "user-agent": UA },
    })
    if (!res.ok) throw new LotteryError(`${label} responded HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) throw new LotteryError(`${label} returned an empty page`)
    cache.set(url, text)
    return text
  } catch (e) {
    if (e instanceof LotteryError) throw e
    if ((e as Error).name === "AbortError") throw new LotteryError(`${label} request timed out`)
    throw new LotteryError(`${label} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function getJson(url: string, label: string): Promise<unknown> {
  const hit = cache.get(url)
  if (hit !== undefined) return hit
  const text = await getText(url, label)
  try {
    const data = JSON.parse(text) as unknown
    cache.set(url, data)
    return data
  } catch {
    throw new LotteryError(`${label} returned invalid JSON`)
  }
}

interface NyRow {
  draw_date?: string
  winning_numbers?: string
  mega_ball?: string
  multiplier?: string
}

function parseNyRow(game: GameDef, row: NyRow): Draw | null {
  const date = String(row.draw_date ?? "").slice(0, 10)
  const numbers = String(row.winning_numbers ?? "")
    .split(/\s+/)
    .map(Number)
    .filter((n) => Number.isFinite(n))
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || numbers.length < game.pick) return null
  const primary = numbers.slice(0, game.pick)
  const special = game.id === "mega-millions" ? [Number(row.mega_ball)] : numbers.slice(game.pick, game.pick + game.special)
  if (!special.length || special.some((n) => !Number.isFinite(n) || n <= 0)) return null
  const draw: Draw = { date, primary, special }
  if (row.multiplier && String(row.multiplier).trim()) draw.multiplier = String(row.multiplier).trim()
  return draw
}

async function fetchUsDraws(game: GameDef, opts: { limit: number; beforeDate?: string; date?: string }): Promise<Draw[]> {
  if (!game.dataset) throw new LotteryError(`${game.id} is not a US game`)
  const url = new URL(`${NY}/${game.dataset}.json`)
  url.searchParams.set("$limit", String(opts.limit))
  if (opts.date) {
    url.searchParams.set("$where", `draw_date between '${opts.date}T00:00:00' and '${opts.date}T23:59:59'`)
  } else if (opts.beforeDate) {
    url.searchParams.set("$order", "draw_date DESC")
    url.searchParams.set("$where", `draw_date < '${opts.beforeDate}T00:00:00'`)
  } else {
    url.searchParams.set("$order", "draw_date DESC")
  }
  const data = await getJson(url.toString(), "New York Open Data")
  if (!Array.isArray(data)) throw new LotteryError("New York Open Data returned an unexpected reply")
  return data.map((row) => parseNyRow(game, row as NyRow)).filter((d): d is Draw => d !== null)
}

function extractUkDraws(html: string): unknown {
  const unesc = html.replace(/\\"/g, '"').replace(/\\\\/g, "\\")
  const marker = '"drawResultsData":{"drawResults":['
  const at = unesc.indexOf(marker)
  if (at < 0) throw new LotteryError("UK National Lottery page did not include draw history")
  const start = at + marker.length - 1
  let depth = 0
  let inStr = false
  let esc = false
  let end = -1
  for (let j = start; j < unesc.length; j++) {
    const ch = unesc[j]
    if (inStr) {
      if (esc) esc = false
      else if (ch === "\\") esc = true
      else if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') inStr = true
    else if (ch === "[") depth++
    else if (ch === "]") {
      depth--
      if (depth === 0) {
        end = j + 1
        break
      }
    }
  }
  if (end < 0) throw new LotteryError("UK National Lottery draw history could not be parsed")
  try {
    return JSON.parse(unesc.slice(start, end))
  } catch {
    throw new LotteryError("UK National Lottery draw history was not valid JSON")
  }
}

interface UkRawDraw {
  drawNo?: number | string
  drawDate?: string
  drawnNumbers?: {
    drawnNumbers?: { primaryNumbers?: unknown; secondaryNumbers?: unknown }
    drawnNumbersAdditional?: { primaryNumbers?: unknown; secondaryNumbers?: unknown } | null
  }
}

function numberList(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value.map(Number).filter((n) => Number.isFinite(n))
}

async function loadUkDraws(game: GameDef): Promise<Draw[]> {
  if (!game.slug) throw new LotteryError(`${game.id} is not a UK game`)
  const url = `${UK}/${game.slug}/draw-history`
  const hit = cache.get(`uk:${game.id}`)
  if (Array.isArray(hit)) return hit as Draw[]
  const html = await getText(url, "UK National Lottery")
  const raw = extractUkDraws(html)
  if (!Array.isArray(raw) || !raw.length) throw new LotteryError("UK National Lottery returned no draws")
  const draws: Draw[] = []
  for (const item of raw as UkRawDraw[]) {
    const date = String(item.drawDate ?? "").slice(0, 10)
    const main = item.drawnNumbers?.drawnNumbers ?? {}
    const primary = numberList(main.primaryNumbers)
    const special = numberList(main.secondaryNumbers)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !primary.length) continue
    const draw: Draw = { date, primary, special }
    if (item.drawNo !== undefined && item.drawNo !== null) draw.drawNumber = String(item.drawNo)
    const add = item.drawnNumbers?.drawnNumbersAdditional
    if (add) {
      const ap = numberList(add.primaryNumbers)
      const as = numberList(add.secondaryNumbers)
      if (ap.length) draw.additional = { primary: ap, special: as }
    }
    draws.push(draw)
  }
  if (!draws.length) throw new LotteryError("UK National Lottery returned no usable draws")
  cache.set(`uk:${game.id}`, draws)
  return draws
}

const pad = (n: number): string => String(n).padStart(2, "0")

function formatDraw(game: GameDef, d: Draw): string {
  const lines = [
    `Draw${d.drawNumber ? ` ${d.drawNumber}` : ""} — ${d.date}`,
    `Numbers: ${d.primary.map(pad).join(" ")} | ${game.specialLabel}: ${d.special.map(pad).join(" ")}`,
  ]
  if (d.multiplier) lines.push(`Multiplier: ${d.multiplier}x`)
  if (d.additional) {
    lines.push(
      `Additional numbers: ${d.additional.primary.map(pad).join(" ")} | ${game.specialLabel}: ${d.additional.special.map(pad).join(" ")}`
    )
  }
  return lines.join("\n")
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; ask for a smaller limit]`
}

export function listGames(): string {
  const lines = ["Lottery games", ""]
  for (const g of GAMES) {
    lines.push(`${g.id} — ${g.name} — pick ${g.pick} numbers + ${g.special} ${g.specialLabel.toLowerCase()} · ${g.source}`)
  }
  lines.push(
    "",
    "Call latest_draw or draw_history with a game id. UK history covers the last 50–100 draws; US history goes back to 2010 (Powerball) or 2002 (Mega Millions)."
  )
  return lines.join("\n")
}

export async function latestDraw(opts: { game: string }): Promise<string> {
  const game = parseGame(opts.game)
  const draws = game.dataset ? await fetchUsDraws(game, { limit: 1 }) : await loadUkDraws(game)
  if (!draws.length) throw new LotteryError(`no draw found for ${game.id}`)
  return [
    `${game.name} — latest draw (${game.source})`,
    "",
    formatDraw(game, draws[0]),
    "",
    'Call check_ticket with your numbers (main numbers first, then the special ball) to compare them.',
  ].join("\n")
}

export async function drawHistory(opts: { game: string; limit?: number; before_date?: string }): Promise<string> {
  const game = parseGame(opts.game)
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new LotteryError("limit must be an integer between 1 and 50")
  const before = opts.before_date ? parseDate(opts.before_date, "before_date") : undefined
  let draws: Draw[]
  if (game.dataset) {
    draws = await fetchUsDraws(game, { limit, beforeDate: before })
  } else {
    const all = await loadUkDraws(game)
    draws = (before ? all.filter((d) => d.date < before) : all).slice(0, limit)
  }
  if (!draws.length) return `No ${game.name} draws found${before ? ` before ${before}` : ""}.`
  const lines = [
    `${game.name} — ${draws.length} draw${draws.length === 1 ? "" : "s"}${before ? ` before ${before}` : ""} (${game.source})`,
    "",
  ]
  for (const d of draws) lines.push(formatDraw(game, d), "")
  return cap(lines.join("\n").trimEnd())
}

export async function checkTicket(opts: { game: string; numbers: number[]; draw_date?: string }): Promise<string> {
  const game = parseGame(opts.game)
  const numbers = opts.numbers
  const expected = game.pick + game.special
  if (!Array.isArray(numbers) || numbers.length !== expected) {
    throw new LotteryError(`${game.id} needs ${expected} numbers (${game.pick} main + ${game.special} ${game.specialLabel.toLowerCase()})`)
  }
  if (numbers.some((n) => !Number.isInteger(n) || n < 1 || n > 99)) {
    throw new LotteryError("numbers must be integers between 1 and 99")
  }
  const date = opts.draw_date ? parseDate(opts.draw_date, "draw_date") : undefined
  let draw: Draw | undefined
  if (game.dataset) {
    const rows = await fetchUsDraws(game, date ? { limit: 5, date } : { limit: 1 })
    draw = rows[0]
  } else {
    const all = await loadUkDraws(game)
    draw = date ? all.find((d) => d.date === date) : all[0]
  }
  if (!draw) {
    throw new LotteryError(`no ${game.name} draw found${date ? ` for ${date}` : ""} (UK history covers recent draws only)`)
  }
  const ticketMain = numbers.slice(0, game.pick)
  const ticketSpecial = numbers.slice(game.pick)
  const mainHits = ticketMain.filter((n) => draw.primary.includes(n))
  const specialHits = ticketSpecial.filter((n) => draw.special.includes(n))
  const list = (arr: number[]): string => (arr.length ? ` (${arr.map(pad).join(", ")})` : "")
  return [
    `${game.name} — draw ${draw.date}${draw.drawNumber ? ` (draw ${draw.drawNumber})` : ""}`,
    `Winning numbers: ${draw.primary.map(pad).join(" ")} | ${game.specialLabel}: ${draw.special.map(pad).join(" ")}`,
    `Your numbers: ${ticketMain.map(pad).join(" ")} | ${game.specialLabel}: ${ticketSpecial.map(pad).join(" ")}`,
    `Main numbers matched: ${mainHits.length} of ${game.pick}${list(mainHits)}`,
    `${game.specialLabel} matched: ${specialHits.length} of ${game.special}${list(specialHits)}`,
  ].join("\n")
}
