import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { currentWeather, dailyForecast, hourlyForecast, parseCurrent, parseForecast } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CURRENT = [
  {
    StationName: "Hải Châu (Tp Đà Nẵng)",
    ProvinceName: "TP. Đà Nẵng",
    Name: "Hải Châu (Tp Đà Nẵng)",
    TimeObservation: "10",
    Province_ID: "032",
    Current_Temp: 27.0,
    Rainfall: 0.0,
    Humidity: 72.0,
    Visibility: null,
    Wind: "Gió tây bắc - tốc độ: 1 m/s",
    Weather_Text: "Mây thay đổi, trời nắng",
    Icon: "Upload/WeatherSymbol/2008/8/22/300.png",
  },
]

const FORECAST = {
  Station: { StationID: "1899", Name: "Phường Hòa Xuân", ProvinceName: "Thành phố Đà Nẵng", StationLat: 15.995433, StationLon: 108.21152 },
  Forecasts: [
    { ForecastDate: "2026-12-23T00:00:00", ForecastHour: 1, T2m: 22.0, Tmax: null, Tmin: null, Speed: 1.0, Direction: 338.0, Prec: 0.01, PoP: 5.0, RH: 82.0, Cloud: 1.0, Weather_Text: "Nhiều mây, không mưa", Weather_War: "" },
    { ForecastDate: "2026-12-23T00:00:00", ForecastHour: 7, T2m: 21.0, Tmax: null, Tmin: null, Speed: 2.0, Direction: 344.0, Prec: 0.2, PoP: 15.0, RH: 85.0, Cloud: 1.0, Weather_Text: "Nhiều mây, không mưa", Weather_War: "" },
    { ForecastDate: "2026-12-23T00:00:00", ForecastHour: 99, T2m: null, Tmax: 27.0, Tmin: 23.0, Speed: 4.0, Direction: 250.0, Prec: 3.4, PoP: 73.0, RH: 82.0, Cloud: 0.8, Weather_Text: "Nhiều mây, có mưa vừa", Weather_War: "" },
    { ForecastDate: "2026-12-24T00:00:00", ForecastHour: 99, T2m: null, Tmax: 26.0, Tmin: 22.0, Speed: 5.0, Direction: 240.0, Prec: 1.2, PoP: 60.0, RH: 80.0, Cloud: 0.7, Weather_Text: "Có mây, có mưa rào và dông vài nơi", Weather_War: "" },
  ],
}

let lastUrl = ""
function stubFetch(body) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } })
  }
}

test("parsers read current weather and forecast payloads", () => {
  const cur = parseCurrent(CURRENT)
  assert.equal(cur.length, 1)
  assert.equal(cur[0].stationName, "Hải Châu (Tp Đà Nẵng)")
  assert.equal(cur[0].tempC, 27)
  assert.equal(cur[0].humidityPct, 72)
  assert.throws(() => parseCurrent({}), /unexpected response/)

  const fc = parseForecast(FORECAST)
  assert.equal(fc.station.name, "Phường Hòa Xuân")
  assert.equal(fc.station.lat, 15.995433)
  assert.equal(fc.hourly.length, 2)
  assert.equal(fc.hourly[0].time, "2026-12-23 01:00")
  assert.equal(fc.hourly[1].tempC, 21)
  assert.equal(fc.daily.length, 2)
  assert.equal(fc.daily[0].minC, 23)
  assert.equal(fc.daily[0].maxC, 27)
  assert.equal(fc.daily[0].weather, "Nhiều mây, có mưa vừa")
  assert.throws(() => parseForecast({ Station: {}, Forecasts: "no" }), /unexpected response/)
})

test("currentWeather formats output and validates coordinates", async () => {
  stubFetch(CURRENT)
  const out = await currentWeather(15.9954, 108.2115)
  assert.equal(lastUrl, "https://khituongvietnam.gov.vn/WeatherApiService/api/wetherlocal?lat=15.9954&lon=108.2115")
  assert.match(out, /^NCHMF Vietnam — current weather$/m)
  assert.match(out, /^- Hải Châu \(Tp Đà Nẵng\), TP\. Đà Nẵng: 27 °C, Mây thay đổi, trời nắng, humidity 72%, rain 0 mm, wind Gió tây bắc - tốc độ: 1 m\/s, observation hour 10$/m)
  await assert.rejects(() => currentWeather(91, 0), /lat must be between -90 and 90/)
  await assert.rejects(() => currentWeather(0, 181), /lon must be between -180 and 180/)
})

test("hourlyForecast and dailyForecast format steps and validate input", async () => {
  stubFetch(FORECAST)
  const hourly = await hourlyForecast(15.9954, 108.2115)
  assert.equal(lastUrl, "https://khituongvietnam.gov.vn/WeatherApiService/api/forecast?lat=15.9954&lon=108.2115")
  assert.match(hourly, /^NCHMF Vietnam — hourly forecast for Phường Hòa Xuân, Thành phố Đà Nẵng \(15\.9954, 108\.2115\)$/m)
  assert.match(hourly, /^- 2026-12-23 01:00: 22 °C, rain 0\.01 mm \(chance 5%\), humidity 82%, wind 1 m\/s at 338°, Nhiều mây, không mưa$/m)
  assert.match(hourly, /^- 2026-12-23 07:00: 21 °C, rain 0\.2 mm \(chance 15%\), humidity 85%, wind 2 m\/s at 344°, Nhiều mây, không mưa$/m)

  const daily = await dailyForecast(15.9954, 108.2115, 1)
  assert.match(daily, /^NCHMF Vietnam — daily forecast for Phường Hòa Xuân, Thành phố Đà Nẵng \(15\.9954, 108\.2115\), 1 days$/m)
  assert.match(daily, /^- 2026-12-23: min 23 °C, max 27 °C, rain 3\.4 mm \(chance 73%\), humidity 82%, wind 4 m\/s at 250°, Nhiều mây, có mưa vừa$/m)
  assert.equal(daily.split("\n").length, 2)
  await assert.rejects(() => dailyForecast(0, 0, 11), /days must be an integer from 1 to 10/)
})

test("HTTP errors are clear", async () => {
  globalThis.fetch = async () => new Response("server error", { status: 500 })
  await assert.rejects(() => currentWeather(21.03, 105.85), /NCHMF responded HTTP 500/)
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
  for (const required of ["current_weather", "hourly_forecast", "daily_forecast"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
