/**
 * Live smoke test against DHMZ Croatia XML feeds.
 */
import { countryObservations, dailyForecast, europeObservations, seaTemperatures } from "../dist/api.js"

const checks = []

const hr = await countryObservations("Zagreb")
checks.push(["current_observations", /^DHMZ Croatia — current observations/.test(hr) && /°C/.test(hr), hr.split("\n")[1] ?? hr.split("\n")[0]])

const eu = await europeObservations("Amsterdam")
checks.push(["europe_observations", /^DHMZ Croatia — European city observations/.test(eu) && /°C/.test(eu), eu.split("\n")[1] ?? eu.split("\n")[0]])

const sea = await seaTemperatures("Dubrovnik")
checks.push(["sea_temperatures", /^DHMZ Croatia — Adriatic sea temperatures/.test(sea) && /°C at/.test(sea), sea.split("\n")[1] ?? sea.split("\n")[0]])

const fc = await dailyForecast("Zagreb")
checks.push(["daily_forecast", /^DHMZ Croatia — daily forecast/.test(fc) && /min .* °C, max .* °C/.test(fc), fc.split("\n")[1] ?? fc.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
