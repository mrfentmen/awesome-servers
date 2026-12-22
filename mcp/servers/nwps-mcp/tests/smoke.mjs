/**
 * Live smoke test against the NOAA National Water Prediction Service API.
 */
import { getGauge, getStageFlow, listGauges, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const gauges = await listGauges({ min_longitude: -90.5, min_latitude: 38.4, max_longitude: -90.0, max_latitude: 38.8, limit: 10 })
checks.push(["list_gauges St Louis", /^NWPS gauges — \d+ match/.test(gauges) && /^ARNM7 — /m.test(gauges), gauges.split("\n")[0]])

const gauge = await getGauge({ gauge_id: "ARNM7" })
checks.push(["get_gauge ARNM7", /^# Meramec River at Arnold \(ARNM7\)$/m.test(gauge) && /USGS ID: 07019300/.test(gauge), gauge.split("\n")[0]])

const stage = await getStageFlow({ gauge_id: "ARNM7", points: 2 })
checks.push(["get_stage_flow ARNM7", /^Observed \(/m.test(stage) && /^- \d{4}-\d{2}-\d{2}T/m.test(stage), stage.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
