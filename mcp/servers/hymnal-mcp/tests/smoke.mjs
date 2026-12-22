/**
 * Live smoke test against the real Open Hymnal JSON file.
 */
import { getHymn, hymnOfTheDay, listHymnCategories, listHymns, randomHymn, resetCache, searchHymns } from "../dist/api.js"

resetCache()
const checks = []

const list = await listHymns({ limit: 3 })
checks.push(["list_hymns", /of \d+/.test(list) && /Hymn \d+ — /.test(list), list.split("\n")[0]])

const search = await searchHymns({ query: "grace", limit: 3 })
checks.push(["search_hymns (grace)", /found|match/i.test(search), search.split("\n")[0]])

const hymn = await getHymn("1")
checks.push(["get_hymn 1", /^Hymn 1 — /m.test(hymn) && /\[Verse 1\]/.test(hymn), hymn.split("\n")[0]])

const categories = await listHymnCategories()
checks.push(["list_categories", /categories, \d+ hymns/.test(categories), categories.split("\n")[0]])

const random = await randomHymn()
checks.push(["random_hymn", /^Hymn \d+ — /m.test(random), random.split("\n")[2] ?? random.split("\n")[0]])

const daily = await hymnOfTheDay("2026-12-22")
checks.push(["hymn_of_the_day", /^Hymn of the day for 2026-12-22/.test(daily), daily.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
