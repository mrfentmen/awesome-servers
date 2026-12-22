/**
 * Live smoke test against the real avesta.org pages.
 */
import { dailyVerse, getText, glossary, listWorks, randomVerse, resetCache, searchScriptures } from "../dist/api.js"

resetCache()
const checks = []

const works = listWorks()
checks.push(["list_works", /25 works/.test(works) && /mihr_yasht/.test(works), works.split("\n")[0]])

const t0 = Date.now()
const yasna28 = await getText("yasna", 28)
checks.push(["get_text yasna 28", /^# Yasna — chapter 28/m.test(yasna28) && /Mazda/.test(yasna28) && !/Notes:/.test(yasna28), `${yasna28.length} chars in ${Date.now() - t0} ms`])

const yasht = await getText("mihr_yasht")
checks.push(["get_text mihr_yasht", /Mithra/.test(yasht) && /^# Mihr Yasht/m.test(yasht), `${yasht.length} chars`])

const vd = await getText("vendidad", 1)
checks.push(["get_text vendidad 1", /Ahura Mazda/.test(vd) && /^# Vendidad/m.test(vd), `${vd.length} chars`])

const t1 = Date.now()
const core = await searchScriptures({ query: "Amesha", limit: 3 })
checks.push(["search_scriptures (core)", /Matches for "Amesha"/.test(core), `${core.split("\n")[0]} in ${Date.now() - t1} ms`])

const g = await glossary("Asha")
checks.push(["glossary Asha", /Asha/.test(g) && /Glossary —/.test(g), g.split("\n")[0]])

const daily = await dailyVerse("2026-12-22")
checks.push(["daily_verse", /^Gathas — Yasna \d+, verse \d+ \(2026-12-22\)/.test(daily), daily.split("\n")[0]])

const rand = await randomVerse()
checks.push(["random_verse", /^Gathas — Yasna \d+, verse \d+/.test(rand), rand.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
