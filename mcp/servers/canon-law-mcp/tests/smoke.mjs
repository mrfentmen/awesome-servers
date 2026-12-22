/**
 * Live smoke test against the Vatican archive of the Code of Canon Law (1983).
 */
import { getCanon, getCanons, listSections, resetCache, searchCanonLaw } from "../dist/api.js"

resetCache()
const checks = []

const sections = await listSections()
checks.push(["list_sections", /^Code of Canon Law \(1983\) — 7 books · \d+ sections · 1752 canons/.test(sections) && /Book 7 — Processes:/.test(sections), sections.split("\n")[0]])

const canon = await getCanon({ number: 1 })
checks.push(["get_canon 1", /^Canon 1 — Code of Canon Law \(1983\)/.test(canon) && /Can\. 1 /.test(canon), canon.split("\n")[0]])

const range = await getCanons({ from: 208, to: 210 })
checks.push(["get_canons 208-210", /^Canons 208-210 \(3 canons\)/.test(range) && /Can\. 208 /.test(range) && /Can\. 210 /.test(range), range.split("\n")[0]])

const book7 = await searchCanonLaw({ query: "excommunication", book: 7, limit: 3 })
checks.push(["search_canon_law book 7", /^Matches for "excommunication" in Book 7 \(Processes\) — showing \d+/.test(book7), book7.split("\n")[0]])

const all = await searchCanonLaw({ query: "acquired rights", limit: 3 })
checks.push(["search_canon_law all", /^Matches for "acquired rights" in the whole Code of Canon Law — showing \d+/.test(all), all.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
