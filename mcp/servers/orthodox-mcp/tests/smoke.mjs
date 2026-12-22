/**
 * Live smoke test against the orthocal.info API.
 */
import { getDay, getMonth, getReadings, getSaints, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const day = await getDay({ date: "2026-12-21" })
checks.push([
  "get_day gregorian",
  /^Orthodox calendar — .*21 December 2026 \(gregorian\)/m.test(day) && /Pentecost/.test(day) && /Epistle: Hebrews 8\.7-13/.test(day),
  day.split("\n")[0],
])

const julian = await getDay({ date: "2026-12-21", calendar: "julian" })
checks.push(["get_day julian", /\(julian\)/m.test(julian) && /Pentecost/.test(julian), julian.split("\n")[0]])

const readings = await getReadings({ date: "2026-12-21" })
checks.push([
  "get_readings",
  /^Orthodox readings — .*21 December 2026/m.test(readings) && /## Epistle — Hebrews 8\.7-13/.test(readings) && /For if that first covenant/.test(readings),
  readings.split("\n")[0],
])

const saints = await getSaints({ date: "2026-12-21" })
checks.push(["get_saints", /^Orthodox saints — /m.test(saints) && /## Virgin Martyr Juliana/.test(saints) && saints.length > 500, saints.split("\n")[0]])

const month = await getMonth({ year: 2026, month: 12 })
checks.push(["get_month", /^Orthodox calendar — December 2026 \(gregorian, 31 days\)/m.test(month) && /^21 — /m.test(month), month.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
