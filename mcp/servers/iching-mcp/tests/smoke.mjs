/**
 * Live smoke test against the pinned I Ching dataset on jsDelivr.
 */
import { getHexagram, listHexagrams, resetCache, searchHexagrams } from "../dist/api.js"

resetCache()
const checks = []

const list = await listHexagrams()
checks.push([
  "list_hexagrams",
  /^The I Ching \(Book of Changes\) — 64 hexagrams/m.test(list) && list.split("\n").filter((l) => /^\d+\. /.test(l)).length === 64,
  list.split("\n")[0],
])

const one = await getHexagram({ number: 1 })
checks.push([
  "get_hexagram 1",
  /^# Hexagram 1 — The Creative \(乾, qián\)/m.test(one) && /dragon lies hidden/i.test(one) && /Judgment:/.test(one),
  one.split("\n")[0],
])

const last = await getHexagram({ number: 64 })
checks.push(["get_hexagram 64", /^# Hexagram 64 — Before Completion/m.test(last) && /young fox/i.test(last), last.split("\n")[0]])

const search = await searchHexagrams({ query: "dragon", limit: 5 })
checks.push(["search_hexagrams dragon", /^Search "dragon" — \d+ hexagram/.test(search) && /\b1\. ䷀ The Creative/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
