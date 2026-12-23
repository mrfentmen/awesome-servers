/**
 * IMGW — Institute of Meteorology and Water Management (Poland) public data.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources (https://danepubliczne.imgw.pl/):
 *  - Synoptic stations: https://danepubliczne.imgw.pl/api/data/synop
 *  - Meteorological stations: https://danepubliczne.imgw.pl/api/data/meteo
 *  - Hydrological stations: https://danepubliczne.imgw.pl/api/data/hydro
 *  - Warnings: https://danepubliczne.imgw.pl/api/data/warningsmeteo and /warningshydro
 */
const UA = "awesome-servers-mcp/1.0 (imgw-mcp)"
const BASE = "https://danepubliczne.imgw.pl/api/data"
const MAX_TEXT = 18000

export class ImgwError extends Error {}

type Json = Record<string, unknown>

async function fetchJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new ImgwError(`IMGW request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new ImgwError(`IMGW responded HTTP ${res.status}`)
  const body = await res.text()
  try {
    return JSON.parse(body)
  } catch {
    throw new ImgwError("IMGW returned invalid JSON")
  }
}

async function fetchList(path: string, what: string): Promise<Json[]> {
  const payload = await fetchJson(`${BASE}/${path}`)
  if (!Array.isArray(payload)) throw new ImgwError(`IMGW returned an unexpected response for ${what}`)
  return payload as Json[]
}

function show(v: unknown): string {
  if (v === null || v === undefined) return "n/a"
  if (typeof v === "number") return String(v)
  if (typeof v === "string") return v.trim() === "" ? "n/a" : v.trim()
  return ""
}

function pick(o: Json, names: string[]): string {
  for (const name of names) {
    for (const k of Object.keys(o)) {
      if (k === name || k.trim().toLowerCase() === name.toLowerCase()) {
        const v = show(o[k])
        if (v && v !== "n/a") return v
      }
    }
  }
  return ""
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkLimit(limit: number, max: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > max) {
    throw new ImgwError(`limit must be an integer from 1 to ${max}`)
  }
}

export async function synopObservations(station?: string): Promise<string> {
  const rows = await fetchList("synop", "synoptic observations")
  const q = norm((station ?? "").trim())
  const list = q ? rows.filter((r) => norm(`${show(r.id_stacji)} ${show(r.stacja)}`).includes(q)) : rows
  if (list.length === 0) throw new ImgwError(`No IMGW synoptic station matches "${station}"`)
  const lines = list.map((r) => {
    const when = [pick(r, ["data_pomiaru"]), pick(r, ["godzina_pomiaru"]) && `${pick(r, ["godzina_pomiaru"])}:00`].filter(Boolean).join(" ")
    return (
      `- ${show(r.id_stacji)} ${show(r.stacja)}${when ? ` (${when})` : ""}: temp ${show(r.temperatura)} °C, ` +
      `wind ${show(r.predkosc_wiatru)} m/s from ${show(r.kierunek_wiatru)}°, ` +
      `humidity ${show(r.wilgotnosc_wzgledna)}%, precipitation ${show(r.suma_opadu)} mm, pressure ${show(r.cisnienie)} hPa`
    )
  })
  return limitText(
    `IMGW — synoptic observations (${list.length} station${list.length === 1 ? "" : "s"}${q ? ` matching "${station}"` : ""})\n${lines.join("\n")}`
  )
}

export async function meteoStations(query?: string, limit = 20): Promise<string> {
  checkLimit(limit, 100)
  const rows = await fetchList("meteo", "meteorological stations")
  const q = norm((query ?? "").trim())
  const list = q ? rows.filter((r) => norm(`${show(r.kod_stacji)} ${show(r.nazwa_stacji)}`).includes(q)) : rows
  if (list.length === 0) throw new ImgwError(`No IMGW meteorological station matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const when = pick(r, ["temperatura_powietrza_data", "opad_10min_data"])
    return (
      `- ${show(r.kod_stacji)} ${show(r.nazwa_stacji)} (lat ${show(r.lat)}, lon ${show(r.lon)}, ${show(r.wysokosc_npm)} m)` +
      `${when ? ` [${when}]` : ""}: temp ${show(r.temperatura_powietrza)} °C, ground ${show(r.temperatura_gruntu)} °C, ` +
      `wind ${show(r.wiatr_srednia_predkosc)} m/s dir ${show(r.wiatr_kierunek)}°, max ${show(r.wiatr_predkosc_maksymalna)} m/s, ` +
      `gust ${show(r.wiatr_poryw_10min)} m/s, humidity ${show(r.wilgotnosc_wzgledna)}%, precip ${show(r.opad_10min)} mm`
    )
  })
  return limitText(
    `IMGW — meteorological stations (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function meteoStation(code: string): Promise<string> {
  const q = norm(code.trim())
  if (!q) throw new ImgwError("code must be a station code or exact station name")
  const rows = await fetchList("meteo", "meteorological stations")
  const r =
    rows.find((x) => norm(show(x.kod_stacji)) === q) || rows.find((x) => norm(show(x.nazwa_stacji)) === q) || null
  if (!r) throw new ImgwError(`No IMGW meteorological station with code or exact name "${code}"`)
  const lines = [
    `IMGW — meteorological station ${show(r.kod_stacji)} ${show(r.nazwa_stacji)}`,
    `- coordinates: lat ${show(r.lat)}, lon ${show(r.lon)}; elevation ${show(r.wysokosc_npm)} m; founded ${show(r.rok_zalozenia_stacji)}`,
    `- air temperature: ${show(r.temperatura_powietrza)} °C (${show(r.temperatura_powietrza_data)})`,
    `- ground temperature: ${show(r.temperatura_gruntu)} °C (${show(r.temperatura_gruntu_data)})`,
    `- wind direction: ${show(r.wiatr_kierunek)}° (${show(r.wiatr_kierunek_data)})`,
    `- mean wind speed: ${show(r.wiatr_srednia_predkosc)} m/s (${show(r.wiatr_srednia_predkosc_data)})`,
    `- maximum wind speed: ${show(r.wiatr_predkosc_maksymalna)} m/s (${show(r.wiatr_predkosc_maksymalna_data)})`,
    `- 10-minute gust: ${show(r.wiatr_poryw_10min)} m/s (${show(r.wiatr_poryw_10min_data)})`,
    `- relative humidity: ${show(r.wilgotnosc_wzgledna)}% (${show(r.wilgotnosc_wzgledna_data)})`,
    `- 10-minute precipitation: ${show(r.opad_10min)} mm (${show(r.opad_10min_data)})`,
  ]
  return limitText(lines.join("\n"))
}

export async function hydroStations(query?: string, limit = 20, river?: string, voivodeship?: string): Promise<string> {
  checkLimit(limit, 100)
  const rows = await fetchList("hydro", "hydrological stations")
  const q = norm((query ?? "").trim())
  const rv = norm((river ?? "").trim())
  const vv = norm((voivodeship ?? "").trim())
  const list = rows.filter((r) => {
    if (q && !norm(`${show(r.id_stacji)} ${show(r.stacja)} ${show(r.rzeka)} ${show(r.wojewodztwo)}`).includes(q)) return false
    if (rv && !norm(show(r.rzeka)).includes(rv)) return false
    if (vv && !norm(show(r.wojewodztwo)).includes(vv)) return false
    return true
  })
  if (list.length === 0) throw new ImgwError("No IMGW hydrological station matches the filters")
  const picked = list.slice(0, limit)
  const lines = picked.map(
    (r) =>
      `- ${show(r.id_stacji)} ${show(r.stacja)} (${show(r.rzeka)}, ${show(r.wojewodztwo)}; lat ${show(r.lat)}, lon ${show(r.lon)}): ` +
      `water level ${show(r.stan_wody)} cm (warning ${show(r.stan_ostrzegawczy)}, alarm ${show(r.stan_alarmowy)}), ` +
      `flow ${show(r.przeplyw)} m³/s, water temp ${show(r.temperatura_wody)} °C, ` +
      `ice ${show(r.zjawisko_lodowe)}, overgrowth ${show(r.zjawisko_zarastania)} (${show(r.stan_wody_data_pomiaru)})`
  )
  return limitText(
    `IMGW — hydrological stations (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function hydroStation(id: string): Promise<string> {
  const q = norm(id.trim())
  if (!q) throw new ImgwError("id must be a station id or exact station name")
  const rows = await fetchList("hydro", "hydrological stations")
  const r =
    rows.find((x) => norm(show(x.id_stacji)) === q) || rows.find((x) => norm(show(x.stacja)) === q) || null
  if (!r) throw new ImgwError(`No IMGW hydrological station with id or exact name "${id}"`)
  const lines = [
    `IMGW — hydrological station ${show(r.id_stacji)} ${show(r.stacja)}`,
    `- river: ${show(r.rzeka)}; voivodeship: ${show(r.wojewodztwo)}`,
    `- coordinates: lat ${show(r.lat)}, lon ${show(r.lon)}; founded ${show(r.rok_zalozenia_stacji)}; river km ${show(r.kilometr_biegu_rzeki)}`,
    `- gauge zero elevation: ${show(r.rzedna_zerawodowskazu)} m`,
    `- water level: ${show(r.stan_wody)} cm (${show(r.stan_wody_data_pomiaru)})`,
    `- warning level: ${show(r.stan_ostrzegawczy)} cm; alarm level: ${show(r.stan_alarmowy)} cm`,
    `- flow: ${show(r.przeplyw)} m³/s (${show(r.przeplyw_data)})`,
    `- water temperature: ${show(r.temperatura_wody)} °C (${show(r.temperatura_wody_data_pomiaru)})`,
    `- ice phenomenon: ${show(r.zjawisko_lodowe)} (${show(r.zjawisko_lodowe_data_pomiaru)})`,
    `- overgrowth phenomenon: ${show(r.zjawisko_zarastania)} (${show(r.zjawisko_zarastania_data_pomiaru)})`,
  ]
  return limitText(lines.join("\n"))
}

function formatWarnings(rows: Json[], kind: string): string {
  if (rows.length === 0) return `IMGW — ${kind} warnings: none`
  const lines = rows.map((r) => {
    const level = pick(r, ["stopień", "stopien"])
    const event = pick(r, ["zdarzenie"])
    const office = pick(r, ["biuro"])
    const from = pick(r, ["data_od"])
    const to = pick(r, ["data_do"])
    const probability = pick(r, ["prawdopodobienstwo"])
    const number = pick(r, ["numer"])
    const published = pick(r, ["opublikowano"])
    const text = pick(r, ["przebieg"])
    const short = text.length > 300 ? `${text.slice(0, 300)}…` : text
    return (
      `- warning ${number || "?"}: ${event || "n/a"} — level ${level || "?"}, probability ${probability || "?"}%, ` +
      `office ${office || "n/a"}, valid ${from || "?"} .. ${to || "?"}${published ? `, published ${published}` : ""}` +
      `${short ? `\n  ${short}` : ""}`
    )
  })
  return limitText(`IMGW — ${kind} warnings (${rows.length})\n${lines.join("\n")}`)
}

export async function weatherWarnings(): Promise<string> {
  const payload = await fetchJson(`${BASE}/warningsmeteo`)
  if (Array.isArray(payload)) return formatWarnings(payload as Json[], "meteorological")
  if (typeof payload === "object" && payload !== null && typeof (payload as Json).message === "string") {
    const message = show((payload as Json).message)
    return `IMGW — meteorological warnings: none${message && message !== "n/a" ? ` (${message})` : ""}`
  }
  throw new ImgwError("IMGW returned an unexpected response for meteorological warnings")
}

export async function hydrologyWarnings(): Promise<string> {
  const payload = await fetchJson(`${BASE}/warningshydro`)
  if (Array.isArray(payload)) return formatWarnings(payload as Json[], "hydrological")
  if (typeof payload === "object" && payload !== null && typeof (payload as Json).message === "string") {
    const message = show((payload as Json).message)
    return `IMGW — hydrological warnings: none${message && message !== "n/a" ? ` (${message})` : ""}`
  }
  throw new ImgwError("IMGW returned an unexpected response for hydrological warnings")
}
