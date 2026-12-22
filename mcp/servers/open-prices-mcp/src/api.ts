/**
 * Open Prices API v1 (Open Food Facts).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Docs: https://prices.openfoodfacts.org/api/docs
 * Source: https://prices.openfoodfacts.org/
 */
const BASE = "https://prices.openfoodfacts.org/api/v1"
const UA = "awesome-servers-mcp/1.0 (open-prices-mcp)"
const MAX_TEXT = 18000

export class OpenPricesError extends Error {}

interface PriceLocation {
  osm_name?: string | null
  osm_display_name?: string | null
  osm_address_city?: string | null
  osm_address_country?: string | null
  osm_type?: string | null
  osm_id?: number | null
  [key: string]: unknown
}

interface ProductRef {
  code?: string | null
  product_name?: string | null
  brands?: string | null
  quantity?: string | null
  categories_tags?: string[]
  [key: string]: unknown
}

interface PriceItem {
  id?: number
  product_code?: string | null
  product_name?: string | null
  price?: number | null
  price_per?: string | null
  price_is_discounted?: boolean | null
  price_without_discount?: number | null
  currency?: string | null
  date?: string | null
  created?: string | null
  updated?: string | null
  category_tag?: string | null
  labels_tags?: string[]
  origins_tags?: string[]
  owner?: string | null
  owner_comment?: string | null
  location_osm_id?: number | null
  location_osm_type?: string | null
  location?: PriceLocation | null
  product?: ProductRef | null
}

interface PriceListResponse {
  items?: PriceItem[]
  page?: number
  pages?: number
  size?: number
  total?: number
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getJson<T>(path: string): Promise<T> {
  const url = `${BASE}${path}`
  const hit = cache.get(url)
  if (hit !== undefined) return hit as T
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    const text = await res.text()
    if (!res.ok) throw new OpenPricesError(`Open Prices responded HTTP ${res.status}`)
    let data: T
    try {
      data = JSON.parse(text) as T
    } catch {
      throw new OpenPricesError("Open Prices returned invalid JSON")
    }
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof OpenPricesError) throw e
    if ((e as Error).name === "AbortError") throw new OpenPricesError("Open Prices request timed out")
    throw new OpenPricesError(`Open Prices request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : ""
}

function productCode(item: PriceItem): string {
  return str(item.product_code) || str(item.product?.code) || "?"
}

function productName(item: PriceItem): string {
  return str(item.product_name) || str(item.product?.product_name) || "(unnamed product)"
}

function priceText(item: PriceItem): string {
  if (typeof item.price !== "number" || !Number.isFinite(item.price)) return "n/a"
  return `${item.price} ${str(item.currency)}`.trim()
}

function itemDate(item: PriceItem): string {
  const d = str(item.date)
  if (d) return d
  const c = str(item.created)
  return c ? c.slice(0, 10) : "n/a"
}

function locName(item: PriceItem): string {
  const loc = item.location
  const name = str(loc?.osm_name) || (str(loc?.osm_display_name).split(",")[0] ?? "").trim()
  const city = str(loc?.osm_address_city)
  if (name) return city && !name.toLowerCase().includes(city.toLowerCase()) ? `${name}, ${city}` : name
  if (item.location_osm_id !== undefined && item.location_osm_id !== null) {
    return `OSM ${str(item.location_osm_type) || "?"} ${item.location_osm_id}`
  }
  return "unknown location"
}

function checkProductCode(raw: string): string {
  const code = raw.trim()
  if (!/^[A-Za-z0-9]{4,30}$/.test(code)) throw new OpenPricesError("product_code must be 4-30 letters or digits (a barcode like 3017620422003)")
  return code
}

function formatList(data: PriceListResponse, heading: string): string {
  const items = Array.isArray(data.items) ? data.items : []
  const total = typeof data.total === "number" ? data.total : items.length
  const page = data.page ?? 1
  const pages = data.pages ?? 1
  if (!items.length) return `${heading} — total ${total} prices. No prices match those filters. Try a different product code, store or currency.`
  const lines = [
    `${heading} — total ${total} prices, page ${page} of ${pages} (showing ${items.length})`,
    "",
  ]
  for (const item of items) {
    const tag = str(item.category_tag)
    lines.push(
      `- #${item.id ?? "?"} — ${itemDate(item)} — ${productName(item)} (${productCode(item)}) — ${priceText(item)} — ${locName(item)}${tag ? ` — ${tag}` : ""}`
    )
  }
  lines.push("", "Call get_price with an id for full details.")
  return cap(lines.join("\n"))
}

async function fetchPrices(params: URLSearchParams): Promise<PriceListResponse> {
  return getJson<PriceListResponse>(`/prices?${params.toString()}`)
}

export async function searchPrices(opts: {
  product_code?: string
  location_osm_id?: number
  location_osm_type?: string
  currency?: string
  order_by?: string
  page?: number
  size?: number
}): Promise<string> {
  const params = new URLSearchParams()
  if (opts.product_code !== undefined) params.set("product_code", checkProductCode(opts.product_code))
  const hasId = opts.location_osm_id !== undefined
  const hasType = opts.location_osm_type !== undefined
  if (hasId !== hasType) throw new OpenPricesError("location_osm_id and location_osm_type must be given together")
  if (hasId) {
    if (!Number.isInteger(opts.location_osm_id) || (opts.location_osm_id ?? 0) < 1) {
      throw new OpenPricesError("location_osm_id must be a positive integer")
    }
    const type = (opts.location_osm_type ?? "").trim().toUpperCase()
    if (!["NODE", "WAY", "RELATION"].includes(type)) throw new OpenPricesError("location_osm_type must be NODE, WAY or RELATION")
    params.set("location_osm_id", String(opts.location_osm_id))
    params.set("location_osm_type", type)
  }
  if (opts.currency !== undefined) {
    const cur = opts.currency.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(cur)) throw new OpenPricesError("currency must be a 3-letter code such as EUR or USD")
    params.set("currency", cur)
  }
  const orderBy = (opts.order_by ?? "-created").trim()
  if (!["-created", "created"].includes(orderBy)) throw new OpenPricesError("order_by must be -created (newest first) or created (oldest first)")
  const page = opts.page ?? 1
  if (!Number.isInteger(page) || page < 1) throw new OpenPricesError("page must be a positive integer")
  const size = opts.size ?? 20
  if (!Number.isInteger(size) || size < 1 || size > 100) throw new OpenPricesError("size must be an integer between 1 and 100")
  params.set("order_by", orderBy)
  params.set("page", String(page))
  params.set("size", String(size))
  const data = await fetchPrices(params)
  return formatList(data, "Open Prices")
}

export async function productPrices(opts: { product_code: string; currency?: string; page?: number; size?: number }): Promise<string> {
  const code = checkProductCode(opts.product_code ?? "")
  const params = new URLSearchParams()
  params.set("product_code", code)
  if (opts.currency !== undefined) {
    const cur = opts.currency.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(cur)) throw new OpenPricesError("currency must be a 3-letter code such as EUR or USD")
    params.set("currency", cur)
  }
  const page = opts.page ?? 1
  if (!Number.isInteger(page) || page < 1) throw new OpenPricesError("page must be a positive integer")
  const size = opts.size ?? 20
  if (!Number.isInteger(size) || size < 1 || size > 100) throw new OpenPricesError("size must be an integer between 1 and 100")
  params.set("order_by", "-created")
  params.set("page", String(page))
  params.set("size", String(size))
  const data = await fetchPrices(params)
  return formatList(data, `Open Prices for product ${code}`)
}

export async function getPrice(opts: { id: number }): Promise<string> {
  const id = opts.id
  if (!Number.isInteger(id) || id < 1) throw new OpenPricesError("id must be a positive integer")
  const item = await getJson<PriceItem>(`/prices/${id}`)
  if (!item || typeof item !== "object" || item.id === undefined) throw new OpenPricesError(`Open Prices returned no price for id ${id}`)
  const lines = [`# Price #${item.id} — ${productName(item)} (${productCode(item)})`]
  lines.push(`Price: ${priceText(item)}${item.price_per ? ` per ${item.price_per}` : ""}`)
  if (item.price_is_discounted) {
    const was = typeof item.price_without_discount === "number" ? ` (without discount ${item.price_without_discount} ${str(item.currency)}`.trim() + ")" : ""
    lines.push(`Discount: yes${was}`)
  }
  lines.push(`Date: ${str(item.date) || "n/a"} · Added: ${str(item.created) || "n/a"}${item.updated ? ` · Updated: ${str(item.updated)}` : ""}`)
  const product = item.product
  if (product) {
    const brand = str(product.brands)
    const quantity = str(product.quantity)
    lines.push(`Product: ${productName(item)} (${productCode(item)})${brand ? ` — brand: ${brand}` : ""}${quantity ? ` — quantity: ${quantity}` : ""}`)
    if (Array.isArray(product.categories_tags) && product.categories_tags.length) {
      lines.push(`Categories: ${product.categories_tags.slice(0, 8).join(", ")}`)
    }
  }
  const loc = item.location
  if (loc) {
    const locLine = [str(loc.osm_name), str(loc.osm_address_city), str(loc.osm_address_country)].filter(Boolean).join(", ")
    const disp = str(loc.osm_display_name)
    lines.push(`Location: ${locLine || disp || "unknown location"}`)
    if (disp) lines.push(`Address: ${disp}`)
    if (loc.osm_type || loc.osm_id) lines.push(`OSM: ${str(loc.osm_type) || str(item.location_osm_type) || "?"} ${str(loc.osm_id) || str(item.location_osm_id) || "?"}`)
  } else if (locName(item) !== "unknown location") {
    lines.push(`Location: ${locName(item)}`)
  }
  if (str(item.category_tag)) lines.push(`Category tag: ${str(item.category_tag)}`)
  if (Array.isArray(item.labels_tags) && item.labels_tags.length) lines.push(`Labels: ${item.labels_tags.join(", ")}`)
  if (Array.isArray(item.origins_tags) && item.origins_tags.length) lines.push(`Origins: ${item.origins_tags.join(", ")}`)
  if (str(item.owner)) lines.push(`Contributed by: ${str(item.owner)}`)
  if (str(item.owner_comment)) lines.push(`Comment: ${str(item.owner_comment)}`)
  lines.push("", `Source: ${BASE}/prices/${item.id}`)
  return cap(lines.join("\n"))
}
