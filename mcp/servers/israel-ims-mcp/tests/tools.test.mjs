import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { forecast, latestObservations, listCities, parseForecast, parseObs } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const OBS = `<RealTimeData>
<HebrewVariablesNames><X>TD</X></HebrewVariablesNames>
<Observation>
  <stn_name>AVNE ETAN</stn_name><stn_num>2</stn_num><time_obs>2026-12-23T04:20:00</time_obs>
  <BP/><DiffR/><RH>43</RH><Rain>0</Rain><TD>12.1</TD><TDmax>13</TDmax><TDmin>11.7</TDmin><WD>70</WD><WS>2.9</WS><WSmax>6</WSmax>
</Observation>
<Observation>
  <stn_name>JERUSALEM</stn_name><stn_num>16</stn_num><time_obs>2026-12-23T04:20:00</time_obs>
  <RH>55</RH><Rain>0.5</Rain><TD>10.5</TD><WD>90</WD><WS/><WSmax/>
</Observation>
</RealTimeData>`

const FC_XML = `<LocationForecasts><Identification><A>1</A></Identification>
<Location><LocationMetaData><LocationId>1</LocationId><LocationNameEng>Jerusalem</LocationNameEng><DisplayLat>31.78</DisplayLat><DisplayLon>35.22</DisplayLon><DisplayHeight>780</DisplayHeight></LocationMetaData>
<LocationData>
<Forecast><ForecastTime>2026-12-22 02:00:00</ForecastTime><Temperature>10.5</Temperature><RelativeHumidity>42</RelativeHumidity><WindSpeed>11</WindSpeed><WindDirection>90</WindDirection><Rain>0.00</Rain><MinTemp>8</MinTemp><MaxTemp>8</MaxTemp><FeelsLike>9</FeelsLike></Forecast>
<Forecast><ForecastTime>2026-12-22 08:00:00</ForecastTime><Temperature>14</Temperature><RelativeHumidity>50</RelativeHumidity><WindSpeed>15</WindSpeed><WindDirection>120</WindDirection><Rain>0.2</Rain><MinTemp>9</MinTemp><MaxTemp>15</MaxTemp><FeelsLike>13</FeelsLike></Forecast>
</LocationData></Location>
<Location><LocationMetaData><LocationId>2</LocationId><LocationNameEng>Tel Aviv - Coast</LocationNameEng><DisplayLat>32.08</DisplayLat><DisplayLon>34.78</DisplayLon><DisplayHeight>5</DisplayHeight></LocationMetaData>
<LocationData><Forecast><ForecastTime>2026-12-22 02:00:00</ForecastTime><Temperature>16</Temperature><MinTemp>12</MinTemp><MaxTemp>18</MaxTemp></Forecast></LocationData></Location>
</LocationForecasts>`

let lastUrl = ""
function stubFetch(body, status = 200) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(body, { status, headers: { "content-type": "application/xml" } })
  }
}

test("parsers read IMS observations and forecast XML", () => {
  const obs = parseObs(OBS)
  assert.equal(obs.length, 2)
  assert.equal(obs[0].name, "AVNE ETAN")
  assert.equal(obs[0].tempC, 12.1)
  assert.equal(obs[0].humidityPct, 43)
  assert.equal(obs[0].windDirDeg, 70)
  assert.equal(obs[0].windGust, 6)
  assert.equal(obs[1].name, "JERUSALEM")
  assert.equal(obs[1].windSpeed, null)
  assert.throws(() => parseObs("<html/>"), /did not return XML/)

  const fc = parseForecast(FC_XML)
  assert.equal(fc.length, 2)
  assert.equal(fc[0].name, "Jerusalem")
  assert.equal(fc[0].heightM, 780)
  assert.equal(fc[0].steps.length, 2)
  assert.equal(fc[0].steps[1].tempC, 14)
  assert.equal(fc[0].steps[1].rainMm, 0.2)
  assert.equal(fc[0].steps[1].feelsLikeC, 13)
  assert.equal(fc[1].name, "Tel Aviv - Coast")
  assert.equal(fc[1].steps[0].humidityPct, null)
  assert.throws(() => parseForecast("<x/>"), /did not return XML/)
})

test("latestObservations formats, filters and validates", async () => {
  stubFetch(OBS)
  const out = await latestObservations()
  assert.equal(lastUrl, "https://ims.gov.il/sites/default/files/ims_data/xml_files/imslasthour.xml")
  assert.match(out, /^Israel Meteorological Service — latest observations \(2 stations\)$/m)
  assert.match(out, /^- AVNE ETAN \(2\) at 2026-12-23T04:20:00: 12\.1 °C, humidity 43%, rain 0 mm, wind 70° 2\.9 \(gust 6\)$/m)
  assert.match(out, /^- JERUSALEM \(16\) at 2026-12-23T04:20:00: 10\.5 °C, humidity 55%, rain 0\.5 mm, wind 90° \?$/m)
  const one = await latestObservations("jeru")
  assert.equal(one.split("\n").length, 2)
  assert.match(one, /JERUSALEM/)
  await assert.rejects(() => latestObservations("nowhere"), /No IMS station matches "nowhere"/)
})

test("listCities lists locations and filters", async () => {
  stubFetch(FC_XML)
  const all = await listCities()
  assert.equal(lastUrl, "https://ims.gov.il/sites/default/files/ims_data/xml_files/isr_cities_1week_6hr_forecast.xml")
  assert.match(all, /^Israel Meteorological Service — forecast locations \(showing 2 of 2\)$/m)
  assert.match(all, /^- 1: Jerusalem \(31\.78, 35\.22, 780 m\)$/m)
  assert.match(all, /^- 2: Tel Aviv - Coast \(32\.08, 34\.78, 5 m\)$/m)
  const one = await listCities("tel")
  assert.match(one, /showing 1 of 1/)
  await assert.rejects(() => listCities("nowhere"), /No IMS forecast location matches "nowhere"/)
  await assert.rejects(() => listCities(undefined, 0), /limit must be an integer from 1 to 200/)
})

test("forecast formats steps, limits matches and validates", async () => {
  stubFetch(FC_XML)
  const out = await forecast("tel aviv", 1)
  assert.match(out, /^Israel Meteorological Service — forecast$/m)
  assert.match(out, /^Tel Aviv - Coast \(id 2, 32\.08, 34\.78, 5 m\)$/m)
  assert.match(out, /^- 2026-12-22 02:00:00: 16 °C, min 12 \/ max 18 °C, humidity \?%, wind \?° \?, rain \? mm$/m)

  const jer = await forecast("1", 2)
  assert.match(jer, /^Jerusalem \(id 1, 31\.78, 35\.22, 780 m\)$/m)
  assert.match(jer, /^- 2026-12-22 02:00:00: 10\.5 °C, min 8 \/ max 8 °C, humidity 42%, wind 90° 11, rain 0 mm, feels like 9 °C$/m)
  assert.match(jer, /^- 2026-12-22 08:00:00: 14 °C, min 9 \/ max 15 °C, humidity 50%, wind 120° 15, rain 0\.2 mm, feels like 13 °C$/m)
  await assert.rejects(() => forecast("nowhere", 2), /No IMS forecast location matches "nowhere"/)
  await assert.rejects(() => forecast("Jerusalem", 0), /steps must be an integer from 1 to 28/)
})

test("HTTP errors are clear", async () => {
  stubFetch("down", 500)
  await assert.rejects(() => latestObservations(), /Israel Meteorological Service responded HTTP 500/)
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
  for (const required of ["latest_observations", "list_cities", "forecast"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
