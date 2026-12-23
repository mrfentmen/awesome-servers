/**
 * Live smoke test against the PurpleAir API v1.
 * Runs only when PURPLEAIR_API_KEY is set.
 */
import { getSensor, searchSensors, sensorHistory } from "../dist/api.js"

if (!process.env.PURPLEAIR_API_KEY) {
  console.log("SKIP purpleair-mcp smoke: PURPLEAIR_API_KEY is not set")
  process.exit(0)
}

const checks = []

const list = await searchSensors({ nwLat: 37.8, nwLon: -122.5, seLat: 37.7, seLon: -122.4, limit: 3 })
checks.push(["search_sensors (San Francisco bbox)", /^PurpleAir — /.test(list), list.split("\n")[0]])

const m = list.match(/^- (\d+):/m)
if (m) {
  const idx = Number(m[1])
  const sensor = await getSensor(idx)
  checks.push([`get_sensor (${idx})`, /^PurpleAir — sensor /.test(sensor), sensor.split("\n")[0]])
  const hist = await sensorHistory(idx, 24, 60)
  checks.push([`sensor_history (${idx})`, /^PurpleAir — sensor /.test(hist), hist.split("\n")[0]])
} else {
  checks.push(["get_sensor", false, "no sensor found in the test bbox"])
}

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
