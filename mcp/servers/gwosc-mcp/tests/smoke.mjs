/**
 * Live smoke test against the GWOSC event API.
 */
import { getEvent, listCatalogs, listEvents, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const cats = await listCatalogs()
checks.push(["list_catalogs", /^GWOSC catalogs — \d+ catalogs, \d+ events$/m.test(cats), cats.split("\n")[0]])

const events = await listEvents({ limit: 3 })
checks.push(["list_events", /^GWOSC events — \d+ matches? of \d+/.test(events) && /^GW\d{6}_\d{6}/m.test(events), events.split("\n")[0]])

let one = ""
try {
  one = await getEvent({ name: "GW250114_082203" })
} catch (e) {
  one = String(e)
}
checks.push(["get_event GW250114_082203", /^# GW250114_082203$/m.test(one) && /Source masses:/.test(one), one.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
