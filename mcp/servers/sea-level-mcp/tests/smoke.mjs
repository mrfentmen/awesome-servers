/**
 * Live smoke test against PSMSL (psmsl.org).
 */
import { getStation, getTideGaugeData, listStations, nearbyStations, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const list = await listStations({ query: "Brest" })
checks.push(["list_stations", /^PSMSL tide gauges — \d+ station/.test(list) && /\b1 — BREST\b/.test(list), list.split("\n")[0]])

const station = await getStation({ id: 12 })
checks.push(["get_station 12", /^# NEW YORK \(THE BATTERY\)/m.test(station) && /Latest annual RLR:/.test(station), station.split("\n")[0]])

const data = await getTideGaugeData({ id: 12, kind: "annual", limit: 3 })
checks.push(["get_tide_gauge_data 12", /annual RLR data.*showing 3 of/.test(data) && /^\d{4}: \d+ mm$/m.test(data), data.split("\n")[0]])

const monthly = await getTideGaugeData({ id: 12, kind: "monthly", limit: 2 })
checks.push(["get_tide_gauge_data monthly", /^\d{4}-\d{2}: \d+ mm$/m.test(monthly), monthly.split("\n")[0]])

const near = await nearbyStations({ lat: 40.7, lon: -74.0, limit: 3 })
checks.push(["nearby_stations", /^PSMSL stations nearest/.test(near) && /NEW YORK \(THE BATTERY\)/.test(near), near.split("\n")[2] ?? near.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
