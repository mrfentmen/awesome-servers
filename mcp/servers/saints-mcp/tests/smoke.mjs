/**
 * Live smoke test against Catholic Online and the Vatican News saints feed.
 */
import { feastDays, getSaint, resetCache, saintOfTheDay, saintsOn, searchSaints } from "../dist/api.js"

resetCache()
const checks = []

const day = await saintOfTheDay({ date: "2026-12-21" })
checks.push(["saint_of_the_day", /^Saint of the Day — Monday, 21 December 2026/.test(day) && day.length > 300, day.split("\n")[1] ?? day.split("\n")[0]])

const on = await saintsOn({ month: 12, day: 21 })
checks.push(["saints_on", /^Saints for 21 December — \d+/.test(on), on.split("\n")[0]])

const bio = await getSaint({ saintId: 93 })
checks.push(["get_saint 93", /Peter Canisius/.test(bio.split("\n")[0]) && bio.length > 300, bio.split("\n")[0]])

const search = await searchSaints({ query: "Patrick", limit: 5 })
checks.push(["search_saints", /Saints matching "Patrick" — \d+ found/.test(search) && /St\. Patrick/.test(search), search.split("\n")[0]])

const feasts = await feastDays({ month: 12 })
checks.push(["feast_days", /^Feast days in December — \d+ days/.test(feasts), feasts.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
