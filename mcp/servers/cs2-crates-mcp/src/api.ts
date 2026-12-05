const API = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json"

export class Cs2CratesError extends Error {}

interface RawCrate {
  id?: string
  name?: string
  type?: string | null
  first_sale_date?: string | null
  contains?: { name?: string }[]
}

export interface Crate {
  id: string
  name: string
  type: string
  items: string
}

export async function crates(limit: number): Promise<Crate[]> {
  let json: RawCrate[]
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new Cs2CratesError(`ByMykel answered ${response.status}`)
    json = (await response.json()) as RawCrate[]
  } catch (error) {
    if (error instanceof Cs2CratesError) throw error
    throw new Cs2CratesError(`ByMykel unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!Array.isArray(json)) throw new Cs2CratesError("ByMykel returned no crates")
  const list = json
    .filter((crate) => crate.name)
    .map((crate) => ({
      id: crate.id ?? "unknown",
      name: crate.name as string,
      type: crate.type ?? "unknown",
      items: (crate.contains ?? [])
        .map((item) => item.name ?? "")
        .filter(Boolean)
        .slice(0, 3)
        .join(", "),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  if (list.length === 0) throw new Cs2CratesError("ByMykel returned no crates")
  return list.slice(0, limit)
}

export function formatCrates(list: Crate[]): string {
  const lines = list.map((crate, index) => {
    const items = crate.items ? ` — e.g. ${crate.items}` : ""
    return `${index + 1}. ${crate.name} — ${crate.type}${items}`
  })
  return `# CS2 cases and capsules\n\n${lines.join("\n")}`
}
