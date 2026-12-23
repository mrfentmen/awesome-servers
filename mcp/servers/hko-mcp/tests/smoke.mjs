/**
 * Live smoke test against the Hong Kong Observatory open data API.
 */
import {
  activeWarnings,
  currentWeather,
  dailyClimate,
  localForecast,
  nineDayForecast,
  specialWeatherTips,
  warningDetails,
} from "../dist/api.js"

const checks = []
const year = new Date().getUTCFullYear()
const run = async (name, fn, ok) => {
  try {
    const out = await fn()
    checks.push([name, ok(out), out.split("\n")[0]])
  } catch (e) {
    checks.push([name, false, `threw: ${e instanceof Error ? e.message : String(e)}`])
  }
}

await run("local_forecast", () => localForecast(), (o) => /^HKO — local weather forecast/.test(o) && /forecast:/.test(o))
await run("nine_day_forecast", () => nineDayForecast(), (o) => /^HKO — 9-day weather forecast/.test(o) && /\d{4}-\d{2}-\d{2}/.test(o))
await run("current_weather", () => currentWeather(), (o) => /^HKO — current weather report/.test(o) && /temperature:/.test(o))
await run("active_warnings", () => activeWarnings(), (o) => /^HKO — active warnings/.test(o))
await run("warning_details", () => warningDetails(), (o) => /^HKO — warning details/.test(o))
await run("special_weather_tips", () => specialWeatherTips(), (o) => /^HKO — special weather tips/.test(o))
await run("daily_mean_temperature", () => dailyClimate("mean", "HKO", year), (o) => /^HKO — Daily Mean Temperature/.test(o) && /records/.test(o))
await run("daily_max_temperature", () => dailyClimate("max", "HKO", year), (o) => /^HKO — Daily Maximum Temperature/.test(o) && /records/.test(o))
await run("daily_min_temperature", () => dailyClimate("min", "HKO", year), (o) => /^HKO — Daily Minimum Temperature/.test(o) && /records/.test(o))

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
