/**
 * Live smoke test against the NCHMF / khituongvietnam.gov.vn JSON API.
 */
import { currentWeather, dailyForecast, hourlyForecast } from "../dist/api.js"

const checks = []

const cur = await currentWeather(21.03, 105.85)
checks.push(["current_weather", /^NCHMF Vietnam — current weather/.test(cur) && /°C/.test(cur), cur.split("\n")[1] ?? cur.split("\n")[0]])

const hourly = await hourlyForecast(21.03, 105.85)
checks.push(["hourly_forecast", /^NCHMF Vietnam — hourly forecast/.test(hourly) && /°C/.test(hourly), hourly.split("\n")[1] ?? hourly.split("\n")[0]])

const daily = await dailyForecast(21.03, 105.85, 3)
checks.push(["daily_forecast", /^NCHMF Vietnam — daily forecast/.test(daily) && /min .* °C, max .* °C/.test(daily), daily.split("\n")[1] ?? daily.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
