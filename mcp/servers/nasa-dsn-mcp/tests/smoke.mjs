/**
 * Live smoke test against the NASA DSN Now XML feed.
 */
import { getDish, getSpacecraft, listSpacecraft, listStations, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const stations = await listStations()
checks.push([
  "list_stations",
  /^NASA DSN Now — snapshot \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/m.test(stations) && /Goldstone|Madrid|Canberra/.test(stations),
  stations.split("\n")[0],
])

const dishMatch = stations.match(/^- (DSS\d{2})/m)
if (dishMatch) {
  const dish = await getDish({ dish_name: dishMatch[1] })
  checks.push(["get_dish", dish.startsWith(`# ${dishMatch[1]} — `) && /Signals \(/.test(dish), dish.split("\n")[0]])
} else {
  checks.push(["get_dish", false, "no dish found"])
}

const craft = await listSpacecraft()
checks.push(["list_spacecraft", /^NASA DSN Now — spacecraft \(snapshot /.test(craft), craft.split("\n")[0]])

const craftMatch = craft.match(/^([A-Za-z0-9()+_.-]+) \(id \d+\)/m)
if (craftMatch) {
  const one = await getSpacecraft({ name: craftMatch[1] })
  checks.push(["get_spacecraft", one.startsWith(`# ${craftMatch[1]} `), one.split("\n")[0]])
} else {
  checks.push(["get_spacecraft", true, "no spacecraft tracked right now"])
}

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
