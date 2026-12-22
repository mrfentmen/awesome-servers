/**
 * Live smoke test against the Lectio API.
 */
import {
  churchCalendar,
  dailyOffice,
  listTraditions,
  readingsForDate,
  resetCache,
  searchReadings,
  todayReadings,
} from "../dist/api.js"

resetCache()
const checks = []

const today = await todayReadings({ tradition: "rcl" })
checks.push(["today_readings", /^Today's lectionary — /.test(today) && /Daily Office/.test(today), today.split("\n")[0]])

const date = await readingsForDate({ date: "2026-12-25", tradition: "rcl" })
checks.push(["readings_for_date", /Christmas/.test(date) && /Gospel: John 1:/.test(date), date.split("\n")[2] ?? date.split("\n")[0]])

const office = await dailyOffice({ date: "2026-12-21" })
checks.push(["daily_office", /Daily Office \(Book of Common Prayer\) — /.test(office) && /Morning Prayer:/.test(office), office.split("\n")[0]])

const traditions = await listTraditions()
checks.push(["list_traditions", /Lectionary traditions — 4/.test(traditions), traditions.split("\n")[0]])

const calendar = await churchCalendar({})
checks.push(["church_calendar", /^Liturgical calendar — current \(RCL\)/m.test(calendar), calendar.split("\n")[1] ?? calendar.split("\n")[0]])

const search = await searchReadings({ query: "psalm 25", limit: 3 })
checks.push(["search_readings", /Readings matching "psalm 25"/.test(search), search.split("\n")[0]])

const rc = await readingsForDate({ date: "2026-12-25", tradition: "rc" })
checks.push(["readings_for_date (rc)", /Roman Catholic/.test(rc) && /Gospel: John 1:1-18/.test(rc), rc.split("\n")[1] ?? rc.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
