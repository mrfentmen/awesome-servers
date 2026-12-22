/**
 * Live smoke test against the Safecast API.
 */
import { listDevices, listMeasurements, recentMeasurements, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const recent = await recentMeasurements({ hours: 48, limit: 3 })
checks.push([
  "recent_measurements",
  /^Safecast recent readings — last 48h/.test(recent) || /^No Safecast readings found in the last 48 hours/.test(recent),
  recent.split("\n")[0],
])

const list = await listMeasurements({ since: "2026-12-20", per_page: 3 })
checks.push(["list_measurements", /^Safecast measurements — \d+ readings/.test(list), list.split("\n")[0]])

const devices = await listDevices()
checks.push(["list_devices", /^Safecast devices — \d+$/m.test(devices), devices.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
