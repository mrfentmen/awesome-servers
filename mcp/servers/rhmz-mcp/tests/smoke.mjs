/**
 * Live smoke test against RHMZ Serbia feeds.
 */
import { currentObservations, riverForecast } from "../dist/api.js"

const checks = []

const obs = await currentObservations()
checks.push(["current_observations", /^RHMZ Serbia — current observations/.test(obs) && /- .+: .*°C/.test(obs), obs.split("\n")[0]])

const water = await riverForecast()
checks.push(["river_forecast", /^RHMZ Serbia — river level forecast/.test(water) && /forecast /.test(water), water.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
