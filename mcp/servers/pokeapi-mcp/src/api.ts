const API = "https://pokeapi.co/api/v2"

export class PokeError extends Error {}

interface Named {
  name?: string
}

interface TextEntry {
  short_effect?: string
  language?: Named
}

interface RawPokemon {
  id?: number
  name?: string
  height?: number
  weight?: number
  types?: { slot?: number; type?: Named }[]
  abilities?: { is_hidden?: boolean; ability?: Named }[]
  stats?: { base_stat?: number; stat?: Named }[]
  sprites?: { front_default?: string | null }
}

interface RawMove {
  name?: string
  type?: Named
  power?: number | null
  accuracy?: number | null
  pp?: number | null
  damage_class?: Named
  effect_entries?: TextEntry[]
}

interface RawAbility {
  name?: string
  generation?: Named
  effect_entries?: TextEntry[]
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (response.status === 404) throw new PokeError(`PokeAPI has no entry for ${url.slice(API.length)}`)
    if (!response.ok) throw new PokeError(`PokeAPI answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof PokeError) throw error
    throw new PokeError(`PokeAPI unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function english(entries: TextEntry[] | undefined): string {
  const entry = (entries ?? []).find((item) => item.language?.name === "english")
  return entry?.short_effect?.replace(/\s+/g, " ").trim() ?? ""
}

function title(name: string | undefined): string {
  if (!name) return "unknown"
  return name
    .split("-")
    .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ")
}

export async function pokemon(name: string): Promise<string> {
  const json = await get<RawPokemon>(`${API}/pokemon/${encodeURIComponent(name.trim().toLowerCase())}`)
  const types = (json.types ?? []).map((item) => item.type?.name ?? "").filter(Boolean)
  const abilities = (json.abilities ?? []).map(
    (item) => `${title(item.ability?.name)}${item.is_hidden ? " (hidden)" : ""}`,
  )
  const stats = (json.stats ?? []).map((item) => `${title(item.stat?.name)} ${item.base_stat ?? "?"}`)
  return [
    `# ${title(json.name)}`,
    "",
    `- National dex: #${json.id ?? "?"}`,
    `- Type: ${types.join(", ") || "unknown"}`,
    `- Abilities: ${abilities.join(", ") || "unknown"}`,
    `- Height: ${json.height ? (json.height / 10).toFixed(1) + " m" : "unknown"}`,
    `- Weight: ${json.weight ? (json.weight / 10).toFixed(1) + " kg" : "unknown"}`,
    `- Base stats: ${stats.join(", ") || "unknown"}`,
    `- Sprite: ${json.sprites?.front_default ?? "none"}`,
  ].join("\n")
}

export async function move(name: string): Promise<string> {
  const json = await get<RawMove>(`${API}/move/${encodeURIComponent(name.trim().toLowerCase())}`)
  return [
    `# ${title(json.name)}`,
    "",
    `- Type: ${title(json.type?.name)}`,
    `- Damage class: ${title(json.damage_class?.name)}`,
    `- Power: ${json.power ?? "varies"}`,
    `- Accuracy: ${json.accuracy ?? "always hits"}`,
    `- PP: ${json.pp ?? "?"}`,
    `- Effect: ${english(json.effect_entries) || "no effect text"}`,
  ].join("\n")
}

export async function ability(name: string): Promise<string> {
  const json = await get<RawAbility>(`${API}/ability/${encodeURIComponent(name.trim().toLowerCase())}`)
  return [
    `# ${title(json.name)}`,
    "",
    `- Introduced: ${title(json.generation?.name)}`,
    `- Effect: ${english(json.effect_entries) || "no effect text"}`,
  ].join("\n")
}
