/**
 * Live smoke test against the GurbaniNow API.
 */
import { dailyHukamnama, getAng, getLine, getShabad, resetCache, searchGurbani } from "../dist/api.js"

resetCache()
const checks = []

const ang = await getAng({ ang: 1 })
checks.push(["get_ang 1", /^Sri Guru Granth Sahib Ji — Ang 1 \(\d+ lines\)/.test(ang) && ang.length > 500, ang.split("\n")[0]])

const shabad = await getShabad({ shabadId: "K96" })
checks.push(["get_shabad K96", /^Shabad K96 — Ang \d+/.test(shabad) && shabad.length > 300, shabad.split("\n")[0]])

const line = await getLine({ lineId: "T08D" })
checks.push(["get_line T08D", /^Line T08D/.test(line) && /English: /.test(line), line.split("\n")[2] ?? line.split("\n")[0]])

const huk = await dailyHukamnama({})
checks.push(["daily_hukamnama", /^Hukamnama — /.test(huk) && /Ang \d+/.test(huk) && huk.length > 300, huk.split("\n")[0]])

const searchEn = await searchGurbani({ query: "love", limit: 3 })
checks.push([
  "search_gurbani love",
  /^Search "love" — English translation word \(\d+ results/.test(searchEn) && /Transliteration: /.test(searchEn) && /English: /.test(searchEn) && /Shabad \d+/.test(searchEn),
  searchEn.split("\n")[0],
])

const searchGu = await searchGurbani({ query: "ਸਤਿਗੁਰ", searchType: "gurmukhi", limit: 2 })
checks.push([
  "search_gurbani ਸਤਿਗੁਰ",
  /^Search "ਸਤਿਗੁਰ" — Gurmukhi full word \(\d+ results/.test(searchGu) && /Shabad \d+/.test(searchGu),
  searchGu.split("\n")[0],
])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
