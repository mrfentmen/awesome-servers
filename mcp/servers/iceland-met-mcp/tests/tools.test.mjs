import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { forecast, latestObservations, listStations, parseForecast, parseObservations, parseStations } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const STATIONS = [
  { station: 1470, name: "Reykjavík Háahlíð", abbr: "REY", type: "sj", lat: 64.128, lon: -21.904, ele: 61, wigos: "0-20000-0-04030" },
  { station: 1, name: "Hveravellir", abbr: "HVE", type: "sj", lat: 64.866, lon: -19.563, ele: 642 },
]

const OBS = [
  {
    station: 1470,
    name: "Reykjavík Háahlíð",
    time: "2026-12-23 03:40:00",
    year: 2026,
    month: 12,
    day: 23,
    hour: 3,
    minute: 40,
    t: 1.2,
    tx: 2.1,
    tn: 0.4,
    rh: 78,
    td: -2.1,
    f: 3.4,
    fg: 7.9,
    d: 70,
    d_txt: "ENE",
    ps: 1005.2,
    p: 998.1,
    r: 0.0,
  },
]

const FORECAST_XML = `<?xml version="1.0" encoding="ISO-8859-1"?>
<forecasts>
  <station id="1470" valid="1">
    <name>Reykjavík Háahlíð</name>
    <atime>2026-12-23 03:00:00</atime>
    <forecast>
      <ftime>2026-12-23 06:00:00</ftime>
      <F>3</F>
      <D>ENE</D>
      <T>1</T>
      <W>Overcast</W>
    </forecast>
    <forecast>
      <ftime>2026-12-23 12:00:00</ftime>
      <F>6</F>
      <D>E</D>
      <T>3</T>
      <W>Light rain</W>
    </forecast>
  </station>
</forecasts>`

let lastUrl = ""
function stubFetch(body, isJson = true) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(isJson ? JSON.stringify(body) : body, { status: 200, headers: { "content-type": isJson ? "application/json" : "application/xml" } })
  }
}

test("parsers read stations, observations and forecast XML", () => {
  const stations = parseStations(STATIONS)
  assert.equal(stations.length, 2)
  assert.equal(stations[0].station, "1470")
  assert.equal(stations[0].name, "Reykjavík Háahlíð")
  assert.equal(stations[0].lat, 64.128)
  assert.throws(() => parseStations({ error: "x" }), /unexpected station list/)

  const obs = parseObservations(OBS)
  assert.equal(obs.length, 1)
  assert.equal(obs[0].t, 1.2)
  assert.equal(obs[0].fg, 7.9)
  assert.equal(obs[0].dTxt, "ENE")
  assert.equal(obs[0].ps, 1005.2)
  assert.throws(() => parseObservations({}), /unexpected observation list/)

  const fc = parseForecast(FORECAST_XML)
  assert.equal(fc.stationId, "1470")
  assert.equal(fc.name, "Reykjavík Háahlíð")
  assert.equal(fc.steps.length, 2)
  assert.equal(fc.steps[0].tempC, 1)
  assert.equal(fc.steps[1].windMs, 6)
  assert.equal(fc.steps[1].weather, "Light rain")
  assert.throws(() => parseForecast("<x/>"), /did not return XML/)
  assert.throws(() => parseForecast("<forecasts></forecasts>"), /no station data/)
})

test("listStations filters by name, abbreviation or id", async () => {
  stubFetch(STATIONS)
  const all = await listStations(undefined, 1)
  assert.match(lastUrl, /\/weather\/stations\?active=true&station_type=sj$/)
  assert.match(all, /^Iceland Met Office — stations \(showing 1 of 2\)$/m)
  assert.match(all, /^- 1: Hveravellir \[HVE\] \(64\.866, -19\.563, 642 m\)$/m)
  const one = await listStations("rey", 10)
  assert.match(one, /^Iceland Met Office — stations matching "rey" \(showing 1 of 1\)$/m)
  assert.match(one, /^- 1470: Reykjavík Háahlíð \[REY\] \(64\.128, -21\.904, 61 m\)$/m)
  await assert.rejects(() => listStations("nowhere"), /No Icelandic weather station matches "nowhere"/)
})

test("latestObservations formats values and validates input", async () => {
  stubFetch(OBS)
  const out = await latestObservations("1470")
  assert.equal(lastUrl, "https://api.vedur.is/weather/observations/aws/10min/latest?parameters=basic&station_id=1470")
  assert.match(out, /^Iceland Met Office — latest observations$/m)
  assert.match(
    out,
    /^- Reykjavík Háahlíð \(1470\) at 2026-12-23 03:40:00: 1\.2 °C, max 2\.1 °C \/ min 0\.4 °C, wind 3\.4 m\/s ENE \(gust 7\.9\), humidity 78%, dew point -2\.1 °C, pressure 1005\.2 hPa, precip 0 mm$/m
  )
  await assert.rejects(() => latestObservations("abc"), /station_id must be a numeric station ID/)
  await assert.rejects(() => latestObservations("1470", "bad param!"), /parameters must look like/)
})

test("forecast formats steps and validates input", async () => {
  stubFetch(FORECAST_XML, false)
  const out = await forecast("1470", 1)
  assert.equal(lastUrl, "https://xmlweather.vedur.is/?op_w=xml&type=forec&lang=en&view=xml&ids=1470")
  assert.match(out, /^Iceland Met Office — forecast for Reykjavík Háahlíð \(station 1470\)$/m)
  assert.equal(out.split("\n").length, 2)
  assert.match(out, /^- 2026-12-23 06:00:00: 1 °C, wind 3 m\/s ENE, Overcast$/m)
  await assert.rejects(() => forecast("1470", 0), /steps must be an integer from 1 to 60/)
})

test("HTTP errors are clear", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 404 })
  await assert.rejects(() => listStations(), /Iceland Met Office responded HTTP 404/)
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

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_stations", "latest_observations", "forecast"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
