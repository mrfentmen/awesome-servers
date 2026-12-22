/**
 * Live smoke test against The Daily Missal API.
 */
import { holyDays, listCalendars, liturgicalDay, massReadings, resetCache, traditionalMass } from "../dist/api.js"

resetCache()
const checks = []

const readings = await massReadings({ date: "2026-12-21", calendar: "us" })
checks.push(["mass_readings", /^Mass readings — Monday, 21 December 2026 · United States/m.test(readings) && /Gospel — /.test(readings), readings.split("\n")[0]])

const day = await liturgicalDay({ date: "2026-12-25", calendar: "general" })
checks.push(["liturgical_day", /Christmas/.test(day) && /Rank: SOLEMNITY/.test(day), day.split("\n")[1] ?? day.split("\n")[0]])

const old = await traditionalMass({ date: "2026-10-06" })
checks.push(["traditional_mass", /Traditional Latin Mass/.test(old) && /St\. Bruno/.test(old), old.split("\n")[1] ?? old.split("\n")[0]])

const feasts = await holyDays({ calendar: "us", year: 2027 })
checks.push(["holy_days", /Feasts and holy days of obligation — 2027 · United States/.test(feasts), feasts.split("\n")[0]])

const cals = listCalendars()
checks.push(["list_calendars", /Calendars on The Daily Missal — 8/.test(cals), cals.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
