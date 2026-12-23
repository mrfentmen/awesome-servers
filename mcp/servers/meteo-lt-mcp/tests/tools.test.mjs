import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  checkDate,
  hydroObservations,
  latestObservations,
  listHydroStations,
  listPlaces,
  listStations,
  observationsByDate,
  placeForecast,
  placeInfo,
  stationInfo,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const STATIONS = [
  { code: "vilniaus-ams", name: "Vilniaus AMS", coordinates: { latitude: 54.625992, longitude: 25.107064 } },
  { code: "kauno-ams", name: "Kauno AMS", coordinates: { latitude: 54.89, longitude: 23.89 } },
]

const STATION_INFO = {
  code: "vilniaus-ams",
  name: "Vilniaus AMS",
  type: "Automatinė meteorologijos stotis",
  coordinates: { latitude: 54.625992, longitude: 25.107064 },
}

const STATION_REF = { code: "vilniaus-ams", name: "Vilniaus AMS", coordinates: { latitude: 54.625992, longitude: 25.107064 } }

const LATEST = {
  station: STATION_REF,
  observations: [
    {
      observationTimeUtc: "2026-12-22 17:00:00",
      airTemperature: 2.5,
      feelsLikeTemperature: 0.6,
      windSpeed: 1.9,
      windGust: 4.8,
      windDirection: 112,
      cloudCover: 100,
      seaLevelPressure: 1014.7,
      relativeHumidity: 99,
      precipitation: 0.4,
      snowDepth: 0,
      conditionCode: "cloudy",
    },
  ],
}

const OBS_DATE = {
  station: STATION_REF,
  observations: [
    {
      observationTimeUtc: "2026-12-22 00:00:00",
      airTemperature: 4.6,
      feelsLikeTemperature: 2.2,
      windSpeed: 2.8,
      windGust: 5.3,
      windDirection: 152,
      cloudCover: null,
      seaLevelPressure: 1010.3,
      relativeHumidity: 99,
      precipitation: 0,
      snowDepth: 0,
      conditionCode: "light-rain",
    },
    {
      observationTimeUtc: "2026-12-22 01:00:00",
      airTemperature: 4.2,
      feelsLikeTemperature: 1.9,
      windSpeed: 2.4,
      windGust: 4.9,
      windDirection: 150,
      cloudCover: 100,
      seaLevelPressure: 1010.1,
      relativeHumidity: 98,
      precipitation: 0,
      snowDepth: 0,
      conditionCode: "cloudy",
    },
  ],
}

const PLACES = [
  { code: "vilnius", name: "Vilnius", administrativeDivision: "Vilniaus miesto savivaldybė", countryCode: "LT", coordinates: { latitude: 54.68705, longitude: 25.28291 } },
  { code: "kaunas", name: "Kaunas", administrativeDivision: "Kauno miesto savivaldybė", countryCode: "LT", coordinates: { latitude: 54.9, longitude: 23.9 } },
]

const PLACE_INFO = {
  code: "vilnius",
  name: "Vilnius",
  administrativeDivision: "Vilniaus miesto savivaldybė",
  country: "Lietuva",
  countryCode: "LT",
  coordinates: { latitude: 54.68705, longitude: 25.28291 },
}

const FC_STEP = {
  forecastTimeUtc: "2026-12-23 16:00:00",
  airTemperature: 3.4,
  feelsLikeTemperature: 1.2,
  windSpeed: 3.1,
  windGust: 6.4,
  windDirection: 180,
  cloudCover: 75,
  seaLevelPressure: 1012.4,
  relativeHumidity: 92,
  precipitation: 0.2,
  conditionCode: "cloudy",
}

const FORECAST = {
  place: { code: "vilnius", name: "Vilnius", administrativeDivision: "Vilniaus miesto savivaldybė", country: "Lietuva", countryCode: "LT", coordinates: { latitude: 54.68705, longitude: 25.28291 } },
  forecastType: "long-term",
  forecastCreationTimeUtc: "2026-12-23 14:17:35",
  forecastTimestamps: [
    FC_STEP,
    { ...FC_STEP, forecastTimeUtc: "2026-12-23 17:00:00", airTemperature: 3.1 },
    { ...FC_STEP, forecastTimeUtc: "2026-12-23 18:00:00", airTemperature: 2.8 },
  ],
}

const HYDRO = [
  { code: "nemajunu-vms", name: "Nemajūnų VMS", waterBody: "Nemunas", coordinates: { latitude: 54.554227, longitude: 24.072006 } },
  { code: "anyksciu-vms", name: "Anykščių VMS", waterBody: "Šventoji", coordinates: { latitude: 55.520924, longitude: 25.091461 } },
]

const HYDRO_OBS = {
  station: { code: "nemajunu-vms", name: "Nemajūnų VMS", waterBody: "Nemunas", coordinates: { latitude: 54.554227, longitude: 24.072006 } },
  observations: [
    { observationTimeUtc: "2026-12-22 00:00:00", waterLevel: 37, waterTemperature: 2.2 },
    { observationTimeUtc: "2026-12-22 01:00:00", waterLevel: 37.2, waterTemperature: 2.1 },
  ],
}

function stubFetch() {
  globalThis.fetch = async (url) => {
    const u = String(url)
    const json = (v) => new Response(JSON.stringify(v), { status: 200 })
    if (u.includes("/stations/vilniaus-ams/observations/latest")) return json(LATEST)
    if (u.includes("/stations/vilniaus-ams/observations/2026-12-22")) return json(OBS_DATE)
    if (u.endsWith("/stations/vilniaus-ams")) return json(STATION_INFO)
    if (u.endsWith("/v1/stations")) return json(STATIONS)
    if (u.includes("/places/vilnius/forecasts/long-term")) return json(FORECAST)
    if (u.endsWith("/places/vilnius")) return json(PLACE_INFO)
    if (u.endsWith("/v1/places")) return json(PLACES)
    if (u.includes("/hydro-stations/nemajunu-vms/observations/measured/2026-12-22")) return json(HYDRO_OBS)
    if (u.endsWith("/v1/hydro-stations")) return json(HYDRO)
    return new Response("not found", { status: 404 })
  }
}

test("checkDate validates calendar dates", () => {
  assert.equal(checkDate("2026-12-22"), "2026-12-22")
  assert.throws(() => checkDate("2026-2-1"), /YYYY-MM-DD/)
  assert.throws(() => checkDate("2026-02-30"), /invalid date/)
  assert.throws(() => checkDate("1999-01-01"), /invalid date/)
})

test("station tools list, inspect and report latest observations", async () => {
  stubFetch()
  const all = await listStations()
  assert.match(all, /^Meteo\.lt — weather stations \(2 matches, showing 2\)$/m)
  assert.match(all, /^- vilniaus-ams: Vilniaus AMS \(54\.625992, 25\.107064\)$/m)
  const one = await listStations("viln")
  assert.match(one, /\(1 match, showing 1\)/)
  await assert.rejects(() => listStations("zzz"), /No meteo\.lt station matches "zzz"/)
  await assert.rejects(() => listStations(undefined, 0), /limit must be an integer from 1 to 200/)

  const info = await stationInfo("vilniaus-ams")
  assert.match(info, /^Meteo\.lt — station vilniaus-ams$/m)
  assert.match(info, /^- type: Automatinė meteorologijos stotis$/m)
  assert.match(info, /^- coordinates \(lat, lon\): 54\.625992, 25\.107064$/m)

  const latest = await latestObservations("vilniaus-ams")
  assert.match(latest, /^Meteo\.lt — latest observations at Vilniaus AMS \(vilniaus-ams\)$/m)
  assert.match(
    latest,
    /^- 2026-12-22 17:00:00: 2\.5 °C, feels 0\.6 °C, wind 112° 1\.9 m\/s \(gust 4\.8\), humidity 99 %, pressure 1014\.7 hPa, precip 0\.4 mm, cloud 100 %, snow 0 cm, cloudy$/m
  )
})

test("observations by date prints hourly rows and handles null values", async () => {
  stubFetch()
  const out = await observationsByDate("vilniaus-ams", "2026-12-22")
  assert.match(out, /^Meteo\.lt — hourly observations at Vilniaus AMS \(vilniaus-ams\) on 2026-12-22 \(2 records\)$/m)
  assert.match(out, /^- 2026-12-22 00:00:00: 4\.6 °C, feels 2\.2 °C, wind 152° 2\.8 m\/s \(gust 5\.3\), humidity 99 %, pressure 1010\.3 hPa, precip 0 mm, cloud n\/a, snow 0 cm, light-rain$/m)
  await assert.rejects(() => observationsByDate("vilniaus-ams", "22-12-2026"), /date must be YYYY-MM-DD/)
})

test("place tools list, inspect and forecast", async () => {
  stubFetch()
  const places = await listPlaces()
  assert.match(places, /^Meteo\.lt — forecast places \(2 matches, showing 2\)$/m)
  assert.match(places, /^- vilnius: Vilnius \(Vilniaus miesto savivaldybė\) — 54\.68705, 25\.28291$/m)
  assert.match(await listPlaces("kaun"), /\(1 match, showing 1\)/)

  const info = await placeInfo("vilnius")
  assert.match(info, /^Meteo\.lt — place vilnius$/m)
  assert.match(info, /^- country: Lietuva \(LT\)$/m)

  const fc = await placeForecast("vilnius", 2)
  assert.match(fc, /^Meteo\.lt — long-term forecast for Vilnius \(vilnius\), created 2026-12-23 14:17:35 \(next 2 of 3 hourly steps\)$/m)
  assert.match(fc, /^- 2026-12-23 16:00:00: 3\.4 °C, feels 1\.2 °C, wind 180° 3\.1 m\/s \(gust 6\.4\), humidity 92 %, pressure 1012\.4 hPa, precip 0\.2 mm, cloud 75 %, cloudy$/m)
  assert.ok(!fc.includes("18:00:00"), "hours limit should cut later steps")
  await assert.rejects(() => placeForecast("vilnius", 100), /hours must be an integer from 1 to 48/)
})

test("hydrology tools list stations and print measured observations", async () => {
  stubFetch()
  const all = await listHydroStations()
  assert.match(all, /^Meteo\.lt — hydrological stations \(2 matches, showing 2\)$/m)
  assert.match(all, /^- nemajunu-vms: Nemajūnų VMS — Nemunas \(54\.554227, 24\.072006\)$/m)
  const one = await listHydroStations("nemun")
  assert.match(one, /\(1 match, showing 1\)/)

  const obs = await hydroObservations("nemajunu-vms", "2026-12-22")
  assert.match(obs, /^Meteo\.lt — hydrological observations at Nemajūnų VMS \(nemajunu-vms, Nemunas\) on 2026-12-22 \(2 records\)$/m)
  assert.match(obs, /^- 2026-12-22 00:00:00: water level 37 cm, water temperature 2\.2 °C$/m)
  assert.match(obs, /^- 2026-12-22 01:00:00: water level 37\.2 cm, water temperature 2\.1 °C$/m)
})

test("HTTP and validation errors are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listStations(), /Meteo\.lt responded HTTP 503/)
  await assert.rejects(() => stationInfo("bad code!"), /station code is not valid/)
  globalThis.fetch = async () => new Response(JSON.stringify({ station: STATION_REF, observations: [] }), { status: 200 })
  await assert.rejects(() => latestObservations("vilniaus-ams"), /no latest observations/)
  globalThis.fetch = async () => new Response("<html>", { status: 200 })
  await assert.rejects(() => listPlaces(), /Meteo\.lt returned invalid JSON/)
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

test("server boots and registers its 9 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 9)
  const names = new Set(tools.map((t) => t.name))
  for (const required of [
    "list_stations",
    "station_info",
    "latest_observations",
    "observations_by_date",
    "list_places",
    "place_info",
    "place_forecast",
    "list_hydro_stations",
    "hydro_observations",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
