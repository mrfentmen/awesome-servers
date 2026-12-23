/**
 * Live smoke test against the SAWS WIS 2.0 OAPI.
 */
import { latestObservations, listStations } from "../dist/api.js"

const checks = []

const stations = await listStations(undefined, 3)
checks.push(["list_stations", /^SAWS South Africa — stations/.test(stations) && /WIGOS/.test(stations), stations.split("\n")[0]])

const obs = await latestObservations(undefined, 5)
checks.push(["latest_observations", /^SAWS South Africa — latest WIS 2\.0 SYNOP observations/.test(obs) && /2026-|2027-/.test(obs), obs.split("\n")[1] ?? obs.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
