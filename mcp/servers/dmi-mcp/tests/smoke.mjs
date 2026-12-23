/**
 * Live smoke test against the DMI Open Data API.
 */
import { latestObservations, listParameters, listStations, observationHistory } from "../dist/api.js"

const checks = []

const params = await listParameters()
checks.push(["list_parameters", /^DMI — observation parameters/.test(params) && /temp_dry/.test(params), params.split("\n")[0]])

const stations = await listStations(undefined, 3)
checks.push(["list_stations", /^DMI — stations/.test(stations) && stations.split("\n").length >= 4, stations.split("\n")[0]])

const latest = await latestObservations("temp_dry", undefined, 24, 5)
checks.push(["latest_observations", /^DMI — latest temp_dry observations/.test(latest) && /- \d+:/.test(latest), latest.split("\n")[0]])

const start = new Date(Date.now() - 48 * 3600 * 1000).toISOString()
const history = await observationHistory("temp_dry", "06181", start)
checks.push(["observation_history", /^DMI — temp_dry at station 06181/.test(history) && /- .*: /.test(history), history.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
