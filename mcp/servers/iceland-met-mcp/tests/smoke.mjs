/**
 * Live smoke test against the Icelandic Met Office APIs.
 */
import { forecast, latestObservations, listStations } from "../dist/api.js"

const checks = []

const stations = await listStations(undefined, 3)
checks.push(["list_stations", /^Iceland Met Office — stations/.test(stations) && /- \d+:/.test(stations), stations.split("\n")[0]])

const obs = await latestObservations("1470")
checks.push(["latest_observations", /^Iceland Met Office — latest observations/.test(obs) && /\(1470\)/.test(obs), obs.split("\n")[1] ?? obs.split("\n")[0]])

const fc = await forecast("1470", 6)
checks.push(["forecast", /^Iceland Met Office — forecast for/.test(fc) && /°C/.test(fc), fc.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
