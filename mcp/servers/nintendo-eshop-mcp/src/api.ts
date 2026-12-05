const API = "https://api.ec.nintendo.com/v1"

export class EshopError extends Error {}

interface Money {
  amount?: string
  currency?: string
}

interface RawPrice {
  title_id?: number
  sales_status?: string
  regular_price?: Money
  discount_price?: Money
}

interface RawPrices {
  personalized?: boolean
  country?: string
  prices?: RawPrice[]
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new EshopError(`Nintendo eShop API answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof EshopError) throw error
    throw new EshopError(`Nintendo eShop API unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function money(value: Money | undefined): string {
  if (!value?.amount) return "unknown price"
  const cents = Number(value.amount)
  if (!Number.isFinite(cents)) return `${value.amount} ${value.currency ?? ""}`.trim()
  return `${(cents / 100).toFixed(2)} ${value.currency ?? ""}`.trim()
}

export async function prices(ids: string): Promise<string> {
  const clean = ids
    .split(",")
    .map((item) => item.trim())
    .filter((item) => /^\d+$/.test(item))
  if (clean.length === 0) throw new EshopError("Give at least one numeric eShop title id")
  const json = await get<RawPrices>(`${API}/price?country=US&lang=en&ids=${clean.join(",")}`)
  const list = json.prices ?? []
  if (list.length === 0) throw new EshopError("Nintendo eShop returned no prices for those ids")
  const rows = list.map((item, index) => {
    const sale = item.sales_status && item.sales_status !== "not_found" ? item.sales_status : "status unknown"
    const discount = item.discount_price?.amount ? `, now ${money(item.discount_price)}` : ""
    return `${index + 1}. ${item.title_id ?? "unknown"} — ${sale} · ${money(item.regular_price)}${discount}`
  })
  return [
    `# Nintendo eShop prices (US)`,
    "",
    `- Currency: ${list[0]?.regular_price?.currency ?? "USD"}`,
    "",
    ...rows,
  ].join("\n")
}
