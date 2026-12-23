import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  hydroStation,
  hydroStations,
  hydrologyWarnings,
  meteoStation,
  meteoStations,
  synopObservations,
  weatherWarnings,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const SYNOP = [
  {
    id_stacji: "12295",
    stacja: "Białystok",
    data_pomiaru: "2026-12-23",
    godzina_pomiaru: "16",
    temperatura: "5",
    predkosc_wiatru: "2",
    kierunek_wiatru: "280",
    wilgotnosc_wzgledna: "95.9",
    suma_opadu: "3.9",
    cisnienie: "1016.9",
  },
  {
    id_stacji: "12500",
    stacja: "Jelenia Góra",
    data_pomiaru: "2026-12-23",
    godzina_pomiaru: "16",
    temperatura: "1",
    predkosc_wiatru: "1",
    kierunek_wiatru: "200",
    wilgotnosc_wzgledna: "88",
    suma_opadu: "0",
    cisnienie: "1005.0",
  },
]

const METEO = [
  {
    kod_stacji: "351230497",
    nazwa_stacji: "WŁODAWA",
    lon: "23.529444",
    lat: "51.553333",
    rok_zalozenia_stacji: "1954",
    wysokosc_npm: "177",
    temperatura_gruntu: "4",
    temperatura_gruntu_data: "2026-12-23 16:40:00",
    temperatura_powietrza: "4.4",
    temperatura_powietrza_data: "2026-12-23 16:50:00",
    wiatr_kierunek: "264",
    wiatr_kierunek_data: "2026-12-23 16:40:00",
    wiatr_srednia_predkosc: "2.5",
    wiatr_srednia_predkosc_data: "2026-12-23 16:40:00",
    wiatr_predkosc_maksymalna: "3.3",
    wiatr_predkosc_maksymalna_data: "2026-12-23 16:40:00",
    wilgotnosc_wzgledna: "97.6",
    wilgotnosc_wzgledna_data: "2026-12-23 16:40:00",
    wiatr_poryw_10min: "9",
    wiatr_poryw_10min_data: "2026-11-28 09:00:00",
    opad_10min: "0",
    opad_10min_data: "2026-12-23 16:40:00",
  },
  {
    kod_stacji: "252210290",
    nazwa_stacji: "RYBIENKO",
    lon: "21.429167",
    lat: "52.577778",
    rok_zalozenia_stacji: "2014",
    wysokosc_npm: "93",
    temperatura_gruntu: null,
    temperatura_gruntu_data: null,
    temperatura_powietrza: null,
    temperatura_powietrza_data: null,
    wiatr_kierunek: null,
    wiatr_kierunek_data: null,
    wiatr_srednia_predkosc: null,
    wiatr_srednia_predkosc_data: null,
    wiatr_predkosc_maksymalna: null,
    wiatr_predkosc_maksymalna_data: null,
    wilgotnosc_wzgledna: null,
    wilgotnosc_wzgledna_data: null,
    wiatr_poryw_10min: null,
    wiatr_poryw_10min_data: null,
    opad_10min: null,
    opad_10min_data: null,
  },
]

const HYDRO = [
  {
    id_stacji: "151140030",
    stacja: "Przewoźniki",
    rzeka: "Skroda",
    wojewodztwo: "lubuskie",
    lon: "14.8217",
    lat: "51.5253",
    rok_zalozenia_stacji: "1957",
    rzedna_zerawodowskazu: "114.049",
    kilometr_biegu_rzeki: "4.22",
    stan_alarmowy: "340",
    stan_ostrzegawczy: "300",
    stan_wody: "233",
    stan_wody_data_pomiaru: "2026-12-23 16:20:00",
    temperatura_wody: null,
    temperatura_wody_data_pomiaru: null,
    przeplyw: "0.12",
    przeplyw_data: "2026-12-23 16:30:00",
    zjawisko_lodowe: "0",
    zjawisko_lodowe_data_pomiaru: "",
    zjawisko_zarastania: "0",
    zjawisko_zarastania_data_pomiaru: "",
  },
  {
    id_stacji: "150180020",
    stacja: "Wyszków",
    rzeka: "Bug",
    wojewodztwo: "mazowieckie",
    lon: "21.45",
    lat: "52.59",
    rok_zalozenia_stacji: "1960",
    rzedna_zerawodowskazu: "100",
    kilometr_biegu_rzeki: "10",
    stan_alarmowy: "400",
    stan_ostrzegawczy: "350",
    stan_wody: "120",
    stan_wody_data_pomiaru: "2026-12-23 16:00:00",
    temperatura_wody: "1.2",
    temperatura_wody_data_pomiaru: "2026-12-23 16:00:00",
    przeplyw: "10.5",
    przeplyw_data: "2026-12-23 16:00:00",
    zjawisko_lodowe: "0",
    zjawisko_lodowe_data_pomiaru: "",
    zjawisko_zarastania: "0",
    zjawisko_zarastania_data_pomiaru: "",
  },
]

const WARNINGS_HYDRO = [
  {
    opublikowano: "2026-05-08 08:46:51",
    "stopień": "-1",
    data_od: "2026-05-08 08:47:41",
    data_do: "9999-12-31 23:59:59",
    prawdopodobienstwo: "90",
    numer: "28",
    biuro: "Biuro Prognoz Hydrologicznych we Wrocławiu",
    zdarzenie: "Susza hydrologiczna",
    przebieg: "W związku z występującymi niskimi przepływami wody w kolejnych dniach spodziewane jest dalsze utrzymywanie się przepływów wody poniżej normy.",
  },
]

const WARNINGS_METEO = [
  {
    opublikowano: "2026-12-23 08:00:00",
    "stopień": "1",
    data_od: "2026-12-23 09:00:00",
    data_do: "2026-12-24 09:00:00",
    prawdopodobienstwo: "80",
    numer: "12",
    biuro: "Biuro Prognoz Meteorologicznych",
    zdarzenie: "Oblodzenie",
    przebieg: "Prognozowane są słabe opady marznące.",
  },
]

let meteoWarningsActive = false

function stubFetch() {
  globalThis.fetch = async (url) => {
    const u = String(url)
    const json = (v) => new Response(JSON.stringify(v), { status: 200 })
    if (u.endsWith("/api/data/synop")) return json(SYNOP)
    if (u.endsWith("/api/data/meteo")) return json(METEO)
    if (u.endsWith("/api/data/hydro")) return json(HYDRO)
    if (u.endsWith("/api/data/warningshydro")) return json(WARNINGS_HYDRO)
    if (u.endsWith("/api/data/warningsmeteo")) {
      return json(meteoWarningsActive ? WARNINGS_METEO : { message: "Brak ostrzeżeń meteorologicznych" })
    }
    return new Response("not found", { status: 404 })
  }
}

test("synoptic observations filter by station and format values", async () => {
  stubFetch()
  const all = await synopObservations()
  assert.match(all, /^IMGW — synoptic observations \(2 stations\)$/m)
  assert.match(all, /^- 12295 Białystok \(2026-12-23 16:00\): temp 5 °C, wind 2 m\/s from 280°, humidity 95\.9%, precipitation 3\.9 mm, pressure 1016\.9 hPa$/m)
  const one = await synopObservations("bialystok")
  assert.match(one, /^IMGW — synoptic observations \(1 station matching "bialystok"\)$/m)
  assert.ok(!one.includes("Jelenia"))
  assert.match(await synopObservations("12500"), /Jelenia Góra/)
  await assert.rejects(() => synopObservations("zzz"), /No IMGW synoptic station matches "zzz"/)
})

test("meteo station list and detail tools", async () => {
  stubFetch()
  const list = await meteoStations()
  assert.match(list, /^IMGW — meteorological stations \(2 matches, showing 2\)$/m)
  assert.match(
    list,
    /^- 351230497 WŁODAWA \(lat 51\.553333, lon 23\.529444, 177 m\) \[2026-12-23 16:50:00\]: temp 4\.4 °C, ground 4 °C, wind 2\.5 m\/s dir 264°, max 3\.3 m\/s, gust 9 m\/s, humidity 97\.6%, precip 0 mm$/m
  )
  assert.match(list, /^- 252210290 RYBIENKO .*: temp n\/a °C, ground n\/a °C/m)
  const one = await meteoStations("wlodawa")
  assert.match(one, /^IMGW — meteorological stations \(1 match, showing 1\)$/m)
  await assert.rejects(() => meteoStations("zzz"), /No IMGW meteorological station matches "zzz"/)
  await assert.rejects(() => meteoStations(undefined, 500), /limit must be an integer from 1 to 100/)

  const detail = await meteoStation("351230497")
  assert.match(detail, /^IMGW — meteorological station 351230497 WŁODAWA$/m)
  assert.match(detail, /^- coordinates: lat 51\.553333, lon 23\.529444; elevation 177 m; founded 1954$/m)
  assert.match(detail, /^- air temperature: 4\.4 °C \(2026-12-23 16:50:00\)$/m)
  assert.match(detail, /^- 10-minute gust: 9 m\/s \(2026-11-28 09:00:00\)$/m)
  const byName = await meteoStation("Włodawa")
  assert.match(byName, /^IMGW — meteorological station 351230497 WŁODAWA$/m)
  await assert.rejects(() => meteoStation("nope"), /No IMGW meteorological station with code or exact name "nope"/)
})

test("hydrological station list and detail tools", async () => {
  stubFetch()
  const all = await hydroStations()
  assert.match(all, /^IMGW — hydrological stations \(2 matches, showing 2\)$/m)
  assert.match(
    all,
    /^- 151140030 Przewoźniki \(Skroda, lubuskie; lat 51\.5253, lon 14\.8217\): water level 233 cm \(warning 300, alarm 340\), flow 0\.12 m³\/s, water temp n\/a °C, ice 0, overgrowth 0 \(2026-12-23 16:20:00\)$/m
  )
  assert.match(await hydroStations(undefined, 20, "bug"), /^IMGW — hydrological stations \(1 match, showing 1\)$/m)
  assert.match(await hydroStations(undefined, 20, undefined, "mazowieckie"), /Wyszków/)
  assert.match(await hydroStations("skroda"), /Przewoźniki/)
  await assert.rejects(() => hydroStations(undefined, 20, "nope"), /No IMGW hydrological station matches the filters/)

  const detail = await hydroStation("151140030")
  assert.match(detail, /^IMGW — hydrological station 151140030 Przewoźniki$/m)
  assert.match(detail, /^- river: Skroda; voivodeship: lubuskie$/m)
  assert.match(detail, /^- water level: 233 cm \(2026-12-23 16:20:00\)$/m)
  assert.match(detail, /^- warning level: 300 cm; alarm level: 340 cm$/m)
  assert.match(detail, /^- flow: 0\.12 m³\/s \(2026-12-23 16:30:00\)$/m)
  assert.match(await hydroStation("Przewoźniki"), /^IMGW — hydrological station 151140030 Przewoźniki$/m)
  await assert.rejects(() => hydroStation("nope"), /No IMGW hydrological station with id or exact name "nope"/)
})

test("weather and hydrology warnings report none and active states", async () => {
  stubFetch()
  meteoWarningsActive = false
  assert.equal(await weatherWarnings(), "IMGW — meteorological warnings: none (Brak ostrzeżeń meteorologicznych)")
  meteoWarningsActive = true
  const active = await weatherWarnings()
  assert.match(active, /^IMGW — meteorological warnings \(1\)$/m)
  assert.match(active, /^- warning 12: Oblodzenie — level 1, probability 80%, office Biuro Prognoz Meteorologicznych, valid 2026-12-23 09:00:00 \.\. 2026-12-24 09:00:00, published 2026-12-23 08:00:00$/m)
  assert.match(active, /\n  Prognozowane są słabe opady marznące\.$/m)

  const hydro = await hydrologyWarnings()
  assert.match(hydro, /^IMGW — hydrological warnings \(1\)$/m)
  assert.match(hydro, /^- warning 28: Susza hydrologiczna — level -1, probability 90%, office Biuro Prognoz Hydrologicznych we Wrocławiu, valid 2026-05-08 08:47:41 \.\. 9999-12-31 23:59:59, published 2026-05-08 08:46:51$/m)
})

test("HTTP and parsing errors are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => synopObservations(), /IMGW responded HTTP 503/)
  globalThis.fetch = async () => new Response("<html>", { status: 200 })
  await assert.rejects(() => hydroStations(), /IMGW returned invalid JSON/)
  globalThis.fetch = async () => new Response(JSON.stringify({ nope: true }), { status: 200 })
  await assert.rejects(() => weatherWarnings(), /unexpected response for meteorological warnings/)
})

function listTools() {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist/index.js"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] })
    let buf = ""
    let tools = null
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error("server did not answer tools/list within 8s"))
    }, 8000)
    child.stdout.on("data", (chunk) => {
      buf += chunk.toString()
      let i
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (!line) continue
        let msg
        try {
          msg = JSON.parse(line)
        } catch {
          continue
        }
        if (msg.id === 2 && msg.result) tools = msg.result.tools
      }
      if (tools) {
        clearTimeout(timer)
        child.kill()
        resolve(tools)
      }
    })
    child.stderr.on("data", () => {})
    child.on("error", reject)
    const send = (o) => child.stdin.write(JSON.stringify(o) + "\n")
    send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } })
    setTimeout(() => send({ jsonrpc: "2.0", method: "notifications/initialized" }), 100)
    setTimeout(() => send({ jsonrpc: "2.0", id: 2, method: "tools/list" }), 200)
  })
}

test("server boots and registers its 7 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 7)
  const names = new Set(tools.map((t) => t.name))
  for (const required of [
    "synop_observations",
    "meteo_stations",
    "meteo_station",
    "hydro_stations",
    "hydro_station",
    "weather_warnings",
    "hydrology_warnings",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
