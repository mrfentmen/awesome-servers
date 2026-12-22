/**
 * The I Ching (Book of Changes) — all 64 hexagrams in James Legge's translation.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Text: James Legge, The Yi King (Sacred Books of the East, vol. XVI, 1882),
 * public domain. The lightly modernised data file is from bibliomantic-mcp
 * (MIT licence), pinned to a commit on jsDelivr:
 *   https://cdn.jsdelivr.net/gh/d4nshields/bibliomantic-mcp@a00302d8f4b4b53494738927f53cc192a834d73a/src/bibliomantic_mcp/data/hexagrams.json
 */
const DATA_URL =
  "https://cdn.jsdelivr.net/gh/d4nshields/bibliomantic-mcp@a00302d8f4b4b53494738927f53cc192a834d73a/src/bibliomantic_mcp/data/hexagrams.json"
const UA = "awesome-servers-mcp/1.0 (iching-mcp)"
const MAX_TEXT = 18000

export class IChingError extends Error {}

interface HexagramLine {
  position: number
  text: string
}

interface Hexagram {
  number: number
  name: string
  chinese: string
  pinyin: string
  symbol: string
  binary: string
  upper: string
  lower: string
  judgment: string
  image: string
  lines: HexagramLine[]
  commentary?: string
}

let cached: Hexagram[] | null = null

export function resetCache(): void {
  cached = null
}

function isHexagram(value: unknown): value is Hexagram {
  if (!value || typeof value !== "object") return false
  const h = value as Record<string, unknown>
  return (
    typeof h.number === "number" &&
    Number.isInteger(h.number) &&
    typeof h.name === "string" &&
    typeof h.judgment === "string" &&
    typeof h.image === "string" &&
    Array.isArray(h.lines) &&
    h.lines.every((l) => l && typeof l === "object" && typeof (l as { text?: unknown }).text === "string")
  )
}

async function loadHexagrams(): Promise<Hexagram[]> {
  if (cached) return cached
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(DATA_URL, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": UA },
    })
    if (!res.ok) throw new IChingError(`I Ching data source responded HTTP ${res.status}`)
    let data: unknown
    try {
      data = await res.json()
    } catch {
      throw new IChingError("I Ching data source returned invalid JSON")
    }
    const hexagrams = (data as { hexagrams?: unknown } | null)?.hexagrams
    if (!Array.isArray(hexagrams) || hexagrams.length !== 64 || !hexagrams.every(isHexagram)) {
      throw new IChingError("I Ching data source returned an invalid dataset")
    }
    cached = hexagrams as Hexagram[]
    return cached
  } catch (e) {
    if (e instanceof IChingError) throw e
    if ((e as Error).name === "AbortError") throw new IChingError("I Ching data request timed out")
    throw new IChingError(`I Ching data request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

function snippet(text: string, query: string, radius = 90): string {
  const at = text.toLowerCase().indexOf(query.toLowerCase())
  if (at < 0) return text.slice(0, 220)
  const start = Math.max(0, at - radius)
  const end = Math.min(text.length, at + query.length + radius)
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

export async function listHexagrams(): Promise<string> {
  const list = await loadHexagrams()
  const lines = [
    "The I Ching (Book of Changes) — 64 hexagrams in James Legge's translation (1882)",
    "",
  ]
  for (const h of list) {
    lines.push(`${h.number}. ${h.symbol} ${h.name} — ${h.pinyin} ${h.chinese} — ${h.upper} over ${h.lower}`)
  }
  lines.push("", "Call get_hexagram with a number (1–64) or a name to read it, or search_hexagrams to search the text.")
  return lines.join("\n")
}

export async function getHexagram(opts: { number?: number; name?: string }): Promise<string> {
  const list = await loadHexagrams()
  const name = (opts.name ?? "").trim()
  if (opts.number === undefined && !name) {
    throw new IChingError("give a hexagram number (1–64) or a name; use list_hexagrams to see all 64")
  }
  let hex: Hexagram | undefined
  if (opts.number !== undefined) {
    const n = opts.number
    if (!Number.isInteger(n) || n < 1 || n > 64) throw new IChingError("number must be an integer between 1 and 64")
    hex = list.find((h) => h.number === n)
  } else {
    if (name.length > 60) throw new IChingError("name must be 60 characters or fewer")
    const q = normalize(name)
    let matches = list.filter((h) => normalize(h.name) === q || normalize(h.pinyin) === q || h.chinese === name)
    if (!matches.length) {
      matches = list.filter((h) => normalize(h.name).includes(q) || normalize(h.pinyin).includes(q))
    }
    if (!matches.length) throw new IChingError(`unknown hexagram "${name}"; use list_hexagrams to see all 64`)
    if (matches.length > 1) {
      throw new IChingError(
        `name "${name}" matches ${matches.length} hexagrams: ${matches.map((h) => `${h.number} ${h.name}`).join("; ")}; pass the number instead`
      )
    }
    hex = matches[0]
  }
  if (!hex) throw new IChingError("hexagram not found")
  const lines = [
    `# Hexagram ${hex.number} — ${hex.name} (${hex.chinese}, ${hex.pinyin})`,
    `Symbol: ${hex.symbol} · Lines: ${hex.binary} · ${hex.upper} over ${hex.lower}`,
    "",
    "Judgment:",
    hex.judgment,
    "",
    "Image:",
    hex.image,
    "",
    "Lines:",
  ]
  for (const line of hex.lines) lines.push(`${line.position}. ${line.text}`)
  if (hex.commentary) lines.push("", "Commentary:", hex.commentary)
  lines.push("", "Source: James Legge, The Yi King (1882), public domain")
  return lines.join("\n")
}

export async function searchHexagrams(opts: { query: string; limit?: number }): Promise<string> {
  const query = (opts.query ?? "").trim()
  if (!query) throw new IChingError("query must not be empty")
  if (query.length > 100) throw new IChingError("query must be 100 characters or fewer")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
    throw new IChingError("limit must be an integer between 1 and 25")
  }
  const list = await loadHexagrams()
  const q = query.toLowerCase()
  const hits: Array<{ hex: Hexagram; where: string; text: string }> = []
  for (const h of list) {
    const fields: Array<[string, string]> = [
      ["Name", `${h.name} (${h.pinyin} ${h.chinese})`],
      ["Judgment", h.judgment],
      ["Image", h.image],
    ]
    for (const line of h.lines) fields.push([`Line ${line.position}`, line.text])
    if (h.commentary) fields.push(["Commentary", h.commentary])
    for (const [where, text] of fields) {
      if (text.toLowerCase().includes(q)) {
        hits.push({ hex: h, where, text: snippet(text, query) })
        break
      }
    }
  }
  if (!hits.length) return `No hexagrams match "${query}". Try another word, or call list_hexagrams.`
  const shown = hits.slice(0, limit)
  const lines = [
    `Search "${query}" — ${hits.length} hexagram${hits.length === 1 ? "" : "s"} matched${hits.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const hit of shown) {
    lines.push(`${hit.hex.number}. ${hit.hex.symbol} ${hit.hex.name} — ${hit.where}: ${hit.text}`)
  }
  return cap(lines.join("\n"))
}
