import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  currentObservations,
  parsePointForecast,
  parsePresent,
  parseStationToday,
  parseThreeDay,
  pointForecast,
  stationHistory,
  threeDayForecast,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const PRESENT = `<observations time="2026-12-23T03:00:00+00:00" >
  <station name="Athenry">
    <temp unit="C">11</temp>
    <symbol>mist-night.png</symbol>
    <weather_text>MIST</weather_text>
    <wind_speed unit="kts">10 </wind_speed>
    <wind_direction> W </wind_direction>
    <humidity unit="%"> 79 </humidity>
    <rainfall unit="mm/h">0.0 </rainfall>
    <pressure unit="hPa">1013</pressure>
  </station>
  <station name="Dublin Airport">
    <temp unit="C">10</temp>
    <symbol>46n.png</symbol>
    <weather_text>LIGHT RAIN</weather_text>
    <wind_speed unit="kts">20 </wind_speed>
    <wind_direction>SW</wind_direction>
    <humidity unit="%"> 86 </humidity>
    <rainfall unit="mm/h"> Trace </rainfall>
    <pressure unit="hPa">1011</pressure>
  </station>
</observations>`

const THREE_DAY = ` <forecast time="2026-12-22T22:00:00" issued="2026-12-22T17:00:00">
  <station>
    <id>03969</id>
    <location>Dublin</location>
    <day>
      <day_num>22</day_num>
      <date>2026-12-22T12:00:00</date>
      <min_temp>6</min_temp>
      <max_temp>6</max_temp>
      <weather>cloudy.png</weather>
      <weather_night>light_rain.png</weather_night>
      <weather_text> CLOUDY</weather_text>
      <weather_textN>LIGHT_RAIN</weather_textN>
      <wind_speed> 20 </wind_speed>
      <wind_dir>W</wind_dir>
      <wind_speed_night> 30 </wind_speed_night>
      <wind_dir_night>WSW</wind_dir_night>
    </day>
    <day>
      <day_num>23</day_num>
      <date>2026-12-23T12:00:00</date>
      <min_temp>9</min_temp>
      <max_temp>13</max_temp>
      <weather>sun.png</weather>
      <weather_night>clear.png</weather_night>
      <wind_speed>15</wind_speed>
      <wind_dir>S</wind_dir>
      <wind_speed_night>10</wind_speed_night>
      <wind_dir_night>SSE</wind_dir_night>
    </day>
  </station>
 </forecast>`

const POINT = `<weatherdata created="2026-12-23T03:40:06Z"><meta/>
<product class="pointData">
<time datatype="forecast" from="2026-12-23T04:00:00Z" to="2026-12-23T04:00:00Z">
  <location altitude="9" latitude="53.2700" longitude="-9.0400">
    <temperature id="TTT" unit="celsius" value="10.9"/>
    <windDirection id="dd" deg="249.0" name="W"/>
    <windSpeed id="ff" mps="7.7" beaufort="4" name="Moderate breeze"/>
    <windGust id="ff_gust" mps="15.4"/>
    <humidity value="87.2" unit="percent"/>
    <pressure id="pr" unit="hPa" value="1013.6"/>
    <precipitation unit="mm" value="0.0"/>
    <symbol id="Cloudy" number="4" name="Cloudy"/>
  </location>
</time>
<time datatype="forecast" from="2026-12-23T05:00:00Z" to="2026-12-23T05:00:00Z">
  <location altitude="9" latitude="53.2700" longitude="-9.0400">
    <temperature id="TTT" unit="celsius" value="10.4"/>
    <windDirection id="dd" deg="250.0" name="W"/>
    <windSpeed id="ff" mps="6.1" beaufort="4" name="Moderate breeze"/>
    <windGust id="ff_gust" mps="12.0"/>
    <humidity value="88.0" unit="percent"/>
    <pressure id="pr" unit="hPa" value="1013.2"/>
    <precipitation unit="mm" value="0.2"/>
    <symbol id="LightRain" number="9" name="Light rain"/>
  </location>
</time>
</product></weatherdata>`

const TODAY = [
  { name: "Dublin Airport", temperature: "10", symbol: "46n", weatherDescription: "Light rain ", windSpeed: "20", windGust: "43", cardinalWindDirection: "SW", windDirection: 225, humidity: " 86 ", rainfall: " 0.01 ", pressure: "1011", date: "23-12-2026", reportTime: "03:00" },
  { name: "Dublin Airport", temperature: "9", symbol: "04n", weatherDescription: "Cloudy", windSpeed: "15", windGust: "30", cardinalWindDirection: "WSW", windDirection: 240, humidity: " 88 ", rainfall: " 0.00 ", pressure: "1012", date: "23-12-2026", reportTime: "04:00" },
]

let calls = 0
function stubFetch(body, status = 200, isJson = false) {
  calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response(isJson ? JSON.stringify(body) : body, { status, headers: { "content-type": isJson ? "application/json" : "text/plain" } })
  }
}

test("parsePresent reads time, temperature, weather, wind, rain and pressure", () => {
  const out = parsePresent(PRESENT)
  assert.equal(out.time, "2026-12-23T03:00:00+00:00")
  assert.equal(out.stations.length, 2)
  assert.equal(out.stations[0].name, "Athenry")
  assert.equal(out.stations[0].tempC, 11)
  assert.equal(out.stations[0].symbol, "mist-night")
  assert.equal(out.stations[0].rainfall, "0.0 mm/h")
  assert.equal(out.stations[1].name, "Dublin Airport")
  assert.equal(out.stations[1].rainfall, "Trace")
  assert.equal(out.stations[1].humidityPct, 86)
  assert.throws(() => parsePresent("<html>nope</html>"), /did not return XML/)
})

test("parseThreeDay and parsePointForecast read station days and hourly steps", () => {
  const three = parseThreeDay(THREE_DAY)
  assert.equal(three.time, "2026-12-22T22:00:00")
  assert.equal(three.issued, "2026-12-22T17:00:00")
  assert.equal(three.stations[0].location, "Dublin")
  assert.equal(three.stations[0].days.length, 2)
  assert.equal(three.stations[0].days[1].maxC, 13)
  assert.equal(three.stations[0].days[1].weather, "sun")
  assert.throws(() => parseThreeDay("<x/>"), /did not return XML/)

  const steps = parsePointForecast(POINT)
  assert.equal(steps.length, 2)
  assert.equal(steps[0].from, "2026-12-23T04:00:00Z")
  assert.equal(steps[0].tempC, 10.9)
  assert.equal(steps[0].windDir, "W")
  assert.equal(steps[0].windGustMs, 15.4)
  assert.equal(steps[0].pressureHpa, 1013.6)
  assert.equal(steps[1].precipMm, 0.2)
  assert.equal(steps[1].symbol, "Light rain")
  assert.throws(() => parsePointForecast("<x/>"), /did not return XML/)
})

test("parseStationToday validates payloads", () => {
  const rows = parseStationToday(TODAY)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].name, "Dublin Airport")
  assert.equal(rows[0].weather, "Light rain")
  assert.throws(() => parseStationToday({}), /did not return a list/)
})

test("tool functions format output and reject bad input", async () => {
  stubFetch(PRESENT)
  const obs = await currentObservations("dublin")
  assert.match(obs, /^Met Éireann — current observations \(2026-12-23T03:00:00\+00:00\)$/m)
  assert.match(obs, /^- Dublin Airport: 10 °C, LIGHT RAIN, wind 20 kts SW, humidity 86%, rain Trace, pressure 1011 hPa$/m)
  await assert.rejects(() => currentObservations("nowhere"), /No Met Éireann station matches "nowhere"/)
  assert.equal(calls, 2)

  stubbing: {
    stubFetch(THREE_DAY)
    const fc = await threeDayForecast("dublin")
    assert.match(fc, /^Met Éireann — 3-day forecast \(forecast 2026-12-22T22:00:00, issued 2026-12-22T17:00:00\)$/m)
    assert.match(fc, /^- 2026-12-23: min 9 °C, max 13 °C, sun \(night clear\), wind 15 kts S \(night 10 kts SSE\)$/m)
    await assert.rejects(() => threeDayForecast("nowhere"), /No Met Éireann forecast station matches "nowhere"/)
  }

  stubFetch(POINT)
  const pf = await pointForecast(53.27, -9.04, 1)
  assert.match(pf, /^Met Éireann — point forecast for 53\.2700, -9\.0400 \(next 1 steps\)$/m)
  assert.match(pf, /^- 2026-12-23T04:00:00Z: 10\.9 °C, wind W 7\.7 m\/s \(gust 15\.4\), humidity 87\.2%, pressure 1013\.6 hPa, precip 0 mm, Cloudy$/m)
  await assert.rejects(() => pointForecast(95, 0, 1), /lat must be between -90 and 90/)
  await assert.rejects(() => pointForecast(0, 0, 0), /hours must be an integer from 1 to 48/)

  stubFetch(TODAY, 200, true)
  const hist = await stationHistory("Dublin", 1)
  assert.match(hist, /^Met Éireann — dublin reports for 23-12-2026 \(latest 1\)$/m)
  assert.match(hist, /^- 04:00 — Dublin Airport: 9 °C, Cloudy, wind 15 km\/h WSW \(gust 30\), humidity 88%, rain 0\.00 mm, pressure 1012 hPa$/m)
  await assert.rejects(() => stationHistory("bad name!"), /station must be a station name/)
})

test("HTTP errors are clear", async () => {
  stubFetch("down", 503)
  await assert.rejects(() => currentObservations(), /Met Éireann responded HTTP 503/)
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => currentObservations(), /Met Éireann request failed: network down/)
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

test("server boots and registers its 4 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 4)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["current_observations", "three_day_forecast", "point_forecast", "station_history"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
