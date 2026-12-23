/**
 * Live smoke test against Met Éireann feeds.
 */
import { currentObservations, pointForecast, stationHistory, threeDayForecast } from "../dist/api.js"

const checks = []

const obs = await currentObservations()
checks.push(["current_observations", /^Met Éireann — current observations/.test(obs) && /- .+: .+ °C/.test(obs), obs.split("\n")[0]])

const fc = await threeDayForecast()
checks.push(["three_day_forecast", /^Met Éireann — 3-day forecast/.test(fc) && /min .* °C/.test(fc), fc.split("\n")[0]])

const point = await pointForecast(53.27, -9.04, 4)
checks.push(["point_forecast", /^Met Éireann — point forecast/.test(point) && /°C/.test(point), point.split("\n")[0]])

const hist = await stationHistory("dublin", 3)
checks.push(["station_history", /^Met Éireann — dublin reports/.test(hist) && /Dublin Airport/.test(hist), hist.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
