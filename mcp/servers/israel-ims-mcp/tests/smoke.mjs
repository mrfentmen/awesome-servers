/**
 * Live smoke test against Israel Meteorological Service XML feeds.
 */
import { forecast, latestObservations, listCities } from "../dist/api.js"

const checks = []

const obs = await latestObservations()
checks.push(["latest_observations", /^Israel Meteorological Service — latest observations/.test(obs) && /°C/.test(obs), obs.split("\n")[1] ?? obs.split("\n")[0]])

const cities = await listCities("Jerusalem", 5)
checks.push(["list_cities", /^Israel Meteorological Service — forecast locations/.test(cities) && /Jerusalem/.test(cities), cities.split("\n")[0]])

const fc = await forecast("Jerusalem", 3)
checks.push(["forecast", /^Israel Meteorological Service — forecast/.test(fc) && /°C/.test(fc), fc.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
