const API = "https://fortnite-api.com/v2"

export class FortniteError extends Error {}

interface LocalizedValue {
  value?: string
  displayValue?: string
}

interface CosmeticData {
  name?: string
  type?: LocalizedValue
  rarity?: LocalizedValue
  series?: LocalizedValue
  images?: { smallIcon?: string; featured?: string | null }
  added?: string
  introduction?: { chapter?: string; season?: string }
}

interface ShopItem extends CosmeticData {
  finalPrice?: number
  regularPrice?: number
}

interface ShopEntry {
  name?: string
  layout?: { name?: string }
  items?: ShopItem[]
  finalPrice?: number
  regularPrice?: number
}

interface Root<T> {
  status?: number
  data?: T
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(25000) })
    if (response.status === 404) throw new FortniteError("Fortnite API has no entry for that name")
    if (!response.ok) throw new FortniteError(`Fortnite API answered ${response.status}`)
    const json = (await response.json()) as Root<T>
    if (json.status && json.status !== 200) throw new FortniteError(`Fortnite API answered ${json.status}`)
    if (json.data === undefined) throw new FortniteError("Fortnite API returned no data")
    return json.data
  } catch (error) {
    if (error instanceof FortniteError) throw error
    throw new FortniteError(`Fortnite API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function value(input: LocalizedValue | undefined): string {
  return input?.displayValue ?? input?.value ?? "unknown"
}

function cosmetic(data: CosmeticData): string {
  const intro = data.introduction
  return [
    `# ${data.name ?? "Unknown cosmetic"}`,
    "",
    `- Type: ${value(data.type)}`,
    `- Rarity: ${value(data.rarity)}`,
    `- Series: ${value(data.series)}`,
    `- Added: ${data.added?.slice(0, 10) ?? "unknown"}${
      intro?.chapter ? ` (chapter ${intro.chapter}, season ${intro.season ?? "?"})` : ""
    }`,
    `- Icon: ${data.images?.smallIcon ?? "none"}`,
  ].join("\n")
}

export async function search(name: string): Promise<string> {
  const data = await get<CosmeticData>(
    `${API}/cosmetics/br/search?name=${encodeURIComponent(name.trim())}&language=en`,
  )
  if (!data.name) throw new FortniteError(`No Fortnite cosmetic matches "${name}"`)
  return cosmetic(data)
}

export async function shop(): Promise<string> {
  const data = await get<{ entries?: ShopEntry[]; date?: string }>(`${API}/shop?language=en`)
  const entries = data.entries ?? []
  if (entries.length === 0) throw new FortniteError("The Fortnite item shop is empty")
  const picks = entries.slice(0, 10).map((entry, index) => {
    const items = (entry.items ?? []).map((item) => item.name ?? "unknown").join(" + ")
    const first = entry.items?.[0]
    const price = entry.finalPrice ?? first?.finalPrice
    const rarity = value(first?.rarity)
    return `${index + 1}. ${items || entry.name || "unknown"} — ${value(first?.type)} · ${rarity}${
      price ? ` · ${price} V-Bucks` : ""
    }`
  })
  return [
    "# Fortnite item shop",
    "",
    `- Updated: ${data.date?.slice(0, 10) ?? "today"}`,
    `- Entries today: ${entries.length}`,
    "",
    ...picks,
  ].join("\n")
}
