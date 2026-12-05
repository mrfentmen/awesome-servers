const FEED = "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions"
const STORE = "https://store.epicgames.com/en-US/p"

const H = {
  "User-Agent": "mrfentmen-epic-games-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class EpicGamesError extends Error {}

interface Element {
  title?: string
  description?: string
  urlSlug?: string
  productSlug?: string
  price?: { totalPrice?: { discountPrice?: number } }
  promotions?: {
    promotionalOffers?: { promotionalOffers?: { startDate?: string; endDate?: string }[] }[]
    upcomingPromotionalOffers?: { promotionalOffers?: { startDate?: string; endDate?: string }[] }[]
  }
}

export interface Offer {
  title: string
  description: string
  url: string | null
  start: string | null
  end: string | null
}

interface Feed {
  data?: {
    Catalog?: {
      searchStore?: {
        elements?: Element[]
      }
    }
  }
}

function windowOf(offer: { startDate?: string; endDate?: string }[] | undefined): { start: string | null; end: string | null } {
  const first = offer?.[0]
  return { start: first?.startDate?.slice(0, 10) ?? null, end: first?.endDate?.slice(0, 10) ?? null }
}

async function fetchFeed(): Promise<Element[]> {
  let json: Feed
  try {
    const response = await fetch(FEED, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new EpicGamesError(`Epic store answered ${response.status}`)
    json = (await response.json()) as Feed
  } catch (error) {
    if (error instanceof EpicGamesError) throw error
    throw new EpicGamesError(`Epic store unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const elements = json.data?.Catalog?.searchStore?.elements
  if (!elements) throw new EpicGamesError("Epic store returned no catalog")
  return elements
}

function toOffer(element: Element, groups: { promotionalOffers?: { startDate?: string; endDate?: string }[] }[] | undefined): Offer | null {
  const slug = element.urlSlug ?? element.productSlug
  if (!element.title || !slug) return null
  const window = windowOf(groups?.[0]?.promotionalOffers)
  return {
    title: element.title,
    description: (element.description ?? "").replace(/<[^>]+>/g, "").trim(),
    url: `${STORE}/${slug.split("/")[0]}`,
    start: window.start,
    end: window.end,
  }
}

export function formatOffers(heading: string, offers: Offer[]): string {
  if (offers.length === 0) return `# ${heading}\n\nNothing matches right now.`
  const lines = offers.map((offer, index) => {
    const when = offer.end ? `free until ${offer.end}` : "free now"
    const start = offer.start ? `from ${offer.start}` : ""
    const window = [when, start].filter(Boolean).join(", ")
    return `${index + 1}. ${offer.title} — ${window}${offer.url ? ` — ${offer.url}` : ""}`
  })
  return `# ${heading}\n\n${lines.join("\n")}`
}

export async function freeNow(): Promise<string> {
  const elements = await fetchFeed()
  const offers = elements
    .filter((element) => (element.price?.totalPrice?.discountPrice ?? 1) === 0)
    .map((element) => toOffer(element, element.promotions?.promotionalOffers))
    .filter((offer): offer is Offer => offer !== null)
  return formatOffers("Free on the Epic Games Store now", offers)
}

export async function freeUpcoming(): Promise<string> {
  const elements = await fetchFeed()
  const offers = elements
    .map((element) => toOffer(element, element.promotions?.upcomingPromotionalOffers))
    .filter((offer): offer is Offer => offer !== null)
  return formatOffers("Coming free on the Epic Games Store", offers)
}
