import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  activeWarnings,
  currentWeather,
  dailyClimate,
  localForecast,
  nineDayForecast,
  specialWeatherTips,
  warningDetails,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const FLW = {
  generalSituation: "An easterly airstream affected the coast of Guangdong yesterday.",
  tcInfo: "",
  fireDangerWarning: "",
  forecastPeriod: "Weather forecast for Hong Kong",
  forecastDesc: "Mainly fine. Cloudy periods in the morning and at night.",
  outlook: "Winds strengthening from the north on Christmas Day.",
  updateTime: "2026-12-24T00:45:00+08:00",
}

const FND = {
  generalSituation: "Under the influence of the easterly airstream, it will be warm during the day.",
  weatherForecast: [
    {
      forecastDate: "20261224",
      week: "Thursday",
      forecastWind: "East to northeast force 2 to 3.",
      forecastWeather: "Mainly fine. Cloudy periods in the morning and at night.",
      forecastMaxtemp: { value: 23, unit: "C" },
      forecastMintemp: { value: 19, unit: "C" },
      forecastMaxrh: { value: 90, unit: "percent" },
      forecastMinrh: { value: 65, unit: "percent" },
      ForecastIcon: 51,
      PSR: "Low",
    },
    {
      forecastDate: "20261225",
      week: "Friday",
      forecastWind: "North force 4 to 5.",
      forecastWeather: "Sunny periods.",
      forecastMaxtemp: { value: 21, unit: "C" },
      forecastMintemp: { value: 15, unit: "C" },
      forecastMaxrh: { value: 80, unit: "percent" },
      forecastMinrh: { value: 55, unit: "percent" },
      PSR: "Low",
    },
  ],
  updateTime: "2026-12-23T16:30:00+08:00",
}

const RHRREAD = {
  rainfall: { data: [{ unit: "mm", place: "Central & Western District", max: 0, main: "FALSE" }] },
  icon: [76],
  iconUpdateTime: "2026-12-23T18:00:00+08:00",
  uvindex: "",
  updateTime: "2026-12-24T00:02:00+08:00",
  temperature: {
    data: [
      { place: "King's Park", value: 20, unit: "C" },
      { place: "Hong Kong Observatory", value: 21, unit: "C" },
    ],
  },
  warningMessage: "",
  humidity: { recordTime: "2026-12-24T00:00:00+08:00", data: [{ unit: "percent", value: 83, place: "Hong Kong Observatory" }] },
}

const WARNSUM = {
  WTS: {
    name: "Thunderstorm Warning",
    code: "WTS",
    actionCode: "ISSUE",
    issueTime: "2026-12-23T10:00:00+08:00",
    updateTime: "2026-12-23T10:00:00+08:00",
    expireTime: "2026-12-23T12:00:00+08:00",
  },
}

const WARNING_INFO = {
  WTS: {
    name: "Thunderstorm Warning",
    code: "WTS",
    actionCode: "ISSUE",
    issueTime: "2026-12-23T10:00:00+08:00",
    updateTime: "2026-12-23T10:00:00+08:00",
    expireTime: "2026-12-23T12:00:00+08:00",
    contents: ["Thunderstorm Warning issued at 10:00 a.m."],
  },
}

const SWT = { swt: [{ updateTime: "2026-12-23T12:00:00+08:00", tip: "Temperatures will drop appreciably on Christmas Day." }] }

const CLMTEMP = {
  type: ["\ufeff日平均氣溫(攝氏度) - 天文台", "Daily Mean Temperature (°C) at the Hong Kong Observatory"],
  fields: ["年/Year", "月/Month", "日/Day", "數值/Value", "數據完整性/data Completeness"],
  data: [
    ["2026", "1", "1", "16.4", ""],
    ["2026", "12", "1", "18.0", "***"],
  ],
}

const CLMMAXT = {
  type: ["\ufeff日最高氣溫(攝氏度) - 天文台", "Daily Maximum Temperature (°C) at the Hong Kong Observatory"],
  data: [["2026", "1", "1", "20.3", ""]],
}

const CLMMINT = {
  type: ["\ufeff日最低氣溫(攝氏度) - 天文台", "Daily Minimum Temperature (°C) at the Hong Kong Observatory"],
  data: [["2026", "1", "1", "13.2", ""]],
}

let warningsActive = false

function stubFetch() {
  globalThis.fetch = async (url) => {
    const u = new URL(String(url))
    const type = u.searchParams.get("dataType")
    const json = (v) => new Response(JSON.stringify(v), { status: 200 })
    if (u.pathname.endsWith("/weather.php")) {
      if (type === "flw") return json(FLW)
      if (type === "fnd") return json(FND)
      if (type === "rhrread") return json(RHRREAD)
      if (type === "warnsum") return json(warningsActive ? WARNSUM : {})
      if (type === "warningInfo") return json(warningsActive ? WARNING_INFO : {})
      if (type === "swt") return json(warningsActive ? SWT : { swt: [] })
    }
    if (u.pathname.endsWith("/opendata.php")) {
      if (type === "CLMTEMP") return json(CLMTEMP)
      if (type === "CLMMAXT") return json(CLMMAXT)
      if (type === "CLMMINT") return json(CLMMINT)
    }
    return new Response("not found", { status: 404 })
  }
}

test("local and 9-day forecasts format cleanly", async () => {
  stubFetch()
  warningsActive = false
  const flw = await localForecast()
  assert.match(flw, /^HKO — local weather forecast \(updated 2026-12-24T00:45:00\+08:00\)$/m)
  assert.match(flw, /^- general situation: An easterly airstream affected the coast of Guangdong yesterday\.$/m)
  assert.match(flw, /^- forecast: Mainly fine\. Cloudy periods in the morning and at night\.$/m)
  assert.match(flw, /^- outlook: Winds strengthening from the north on Christmas Day\.$/m)

  const fnd = await nineDayForecast()
  assert.match(fnd, /^HKO — 9-day weather forecast \(updated 2026-12-23T16:30:00\+08:00\)$/m)
  assert.match(fnd, /^- 2026-12-24 \(Thursday\): Mainly fine\. Cloudy periods in the morning and at night\., 19–23 C, humidity 65–90 percent, wind East to northeast force 2 to 3\., PSR Low$/m)
  assert.match(fnd, /^- 2026-12-25 \(Friday\): Sunny periods\., 15–21 C, humidity 55–80 percent, wind North force 4 to 5\., PSR Low$/m)
  assert.ok(!fnd.includes("tropical cyclone"), "empty tcInfo should be omitted")
})

test("current weather report lists district values", async () => {
  stubFetch()
  const out = await currentWeather()
  assert.match(out, /^HKO — current weather report \(updated 2026-12-24T00:02:00\+08:00\)$/m)
  assert.match(out, /^  - King's Park: 20 C$/m)
  assert.match(out, /^  - Hong Kong Observatory: 21 C$/m)
  assert.match(out, /^  - Hong Kong Observatory: 83 percent$/m)
  assert.match(out, /^  - Central & Western District: 0 mm$/m)
  assert.match(out, /^- icon updated: 2026-12-23T18:00:00\+08:00$/m)
})

test("warnings and special tips report none and active states", async () => {
  stubFetch()
  warningsActive = false
  assert.equal(await activeWarnings(), "HKO — active warnings: none")
  assert.equal(await warningDetails(), "HKO — warning details: none (no active warnings)")
  assert.equal(await specialWeatherTips(), "HKO — special weather tips: none")

  warningsActive = true
  const warn = await activeWarnings()
  assert.match(warn, /^HKO — active warnings \(1\)$/m)
  assert.match(warn, /^- Thunderstorm Warning WTS \(actionCode ISSUE, issueTime 2026-12-23T10:00:00\+08:00, updateTime 2026-12-23T10:00:00\+08:00, expireTime 2026-12-23T12:00:00\+08:00\)$/m)

  const details = await warningDetails()
  assert.match(details, /^HKO — warning details \(1\)$/m)
  assert.match(details, /^- Thunderstorm Warning WTS \(.*\) — contents: Thunderstorm Warning issued at 10:00 a\.m\.$/m)

  const tips = await specialWeatherTips()
  assert.match(tips, /^HKO — special weather tips \(1\)$/m)
  assert.match(tips, /^- updateTime: 2026-12-23T12:00:00\+08:00, tip: Temperatures will drop appreciably on Christmas Day\.$/m)
})

test("daily climate records filter by year and month", async () => {
  stubFetch()
  warningsActive = false
  const mean = await dailyClimate("mean", "HKO", 2026)
  assert.match(mean, /^HKO — Daily Mean Temperature \(°C\) at the Hong Kong Observatory \(station HKO, 2026\) — 2 records$/m)
  assert.match(mean, /^- 2026-01-01: 16\.4 °C$/m)
  assert.match(mean, /^- 2026-12-01: 18\.0 °C \[\*\*\*\]$/m)

  const jan = await dailyClimate("mean", "HKO", 2026, 1)
  assert.match(jan, /\(station HKO, 2026-01\) — 1 records/)
  assert.ok(!jan.includes("2026-12-01"))
  await assert.rejects(() => dailyClimate("mean", "HKO", 2026, 2), /no daily mean temperature records for station HKO in 2026-02/)

  const max = await dailyClimate("max", "HKO", 2026)
  assert.match(max, /Daily Maximum Temperature \(°C\) at the Hong Kong Observatory/)
  assert.match(max, /^- 2026-01-01: 20\.3 °C$/m)
  const min = await dailyClimate("min", "HKO", 2026)
  assert.match(min, /Daily Minimum Temperature \(°C\) at the Hong Kong Observatory/)
  assert.match(min, /^- 2026-01-01: 13\.2 °C$/m)

  await assert.rejects(() => dailyClimate("mean", "bad code!", 2026), /station must be an HKO station code/)
  await assert.rejects(() => dailyClimate("mean", "HKO", 1800), /year must be an integer from 1884 to 2100/)
  await assert.rejects(() => dailyClimate("mean", "HKO", 2026, 13), /month must be an integer from 1 to 12/)
})

test("HTTP and non-JSON responses are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => localForecast(), /HKO responded HTTP 503/)
  globalThis.fetch = async () => new Response('<html>Please include valid parameters in API request.</html>', { status: 200 })
  await assert.rejects(() => localForecast(), /HKO returned an unexpected response/)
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
    "local_forecast",
    "nine_day_forecast",
    "current_weather",
    "active_warnings",
    "warning_details",
    "special_weather_tips",
    "daily_mean_temperature",
    "daily_max_temperature",
    "daily_min_temperature",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
