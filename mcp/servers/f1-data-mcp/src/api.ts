const API = "https://api.jolpi.ca/ergast/f1"

const H = {
  "User-Agent": "mrfentmen-f1-data-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class F1DataError extends Error {}

interface RawRace {
  round?: string
  raceName?: string
  date?: string
  Circuit?: { circuitName?: string; Location?: { locality?: string; country?: string } }
}

interface RawRaceTable {
  season?: string
  Races?: RawRace[]
}

interface RawDriverStanding {
  position?: string
  points?: string
  wins?: string
  Driver?: { givenName?: string; familyName?: string }
  Constructors?: { name?: string }[]
}

interface RacesResponse {
  MRData?: { RaceTable?: RawRaceTable }
}

interface StandingsResponse {
  MRData?: {
    StandingsTable?: {
      StandingsLists?: { DriverStandings?: RawDriverStanding[] }[]
    }
  }
}

function seasonNumber(value: string): string {
  const trimmed = value.trim().toLowerCase()
  if (trimmed === "current") return "current"
  if (!/^\d{4}$/.test(trimmed)) throw new F1DataError(`not a season: ${value}`)
  return trimmed
}

async function get<T>(url: URL): Promise<T> {
  try {
    const response = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new F1DataError(`Jolpica answered ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof F1DataError) throw error
    throw new F1DataError(`Jolpica unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export interface Race {
  round: string
  name: string
  circuit: string
  place: string
  date: string
}

export async function races(season: string): Promise<{ season: string; list: Race[] }> {
  const id = seasonNumber(season)
  const url = new URL(`${API}/${id}/races.json`)
  url.searchParams.set("limit", "30")
  const json = await get<RacesResponse>(url)
  const table = json.MRData?.RaceTable
  const list = (table?.Races ?? [])
    .filter((race) => race.round && race.raceName)
    .map((race) => {
      const place = [race.Circuit?.Location?.locality, race.Circuit?.Location?.country]
        .filter(Boolean)
        .join(", ")
      return {
        round: race.round as string,
        name: race.raceName as string,
        circuit: race.Circuit?.circuitName ?? "unknown circuit",
        place,
        date: race.date ?? "unknown",
      }
    })
  if (list.length === 0) throw new F1DataError(`No races found for season ${season}`)
  return { season: table?.season ?? season, list }
}

export function formatRaces(season: string, list: Race[]): string {
  const lines = list.map((race, index) => {
    return `${index + 1}. Round ${race.round} — ${race.name} — ${race.circuit}, ${race.place} — ${race.date}`
  })
  return `# F1 races, season ${season}\n\n${lines.join("\n")}`
}

export async function standings(season: string): Promise<{ season: string; list: string[] }> {
  const id = seasonNumber(season)
  const url = new URL(`${API}/${id}/driverstandings.json`)
  const json = await get<StandingsResponse>(url)
  const table = json.MRData?.StandingsTable
  const list = (table?.StandingsLists?.[0]?.DriverStandings ?? [])
    .filter((standing) => standing.Driver?.familyName)
    .map((standing) => {
      const name = `${standing.Driver?.givenName ?? ""} ${standing.Driver?.familyName ?? ""}`.trim()
      const team = standing.Constructors?.[0]?.name ? ` (${standing.Constructors[0].name})` : ""
      return `${standing.position ?? "?"}. ${name}${team} — ${standing.points ?? "0"} points, ${standing.wins ?? "0"} wins`
    })
  if (list.length === 0) throw new F1DataError(`No driver standings found for season ${season}`)
  return { season: id, list }
}

export function formatStandings(season: string, list: string[]): string {
  return `# F1 driver standings, season ${season}\n\n${list.join("\n")}`
}
