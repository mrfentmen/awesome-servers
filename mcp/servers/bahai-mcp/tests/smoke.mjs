/**
 * Live smoke test against the Baháʼí Reference Library XHTML downloads.
 */
import { getSection, listSections, listWorks, resetCache, searchWork } from "../dist/api.js"

resetCache()
const checks = []

const list = listWorks()
checks.push(["list_works", /^kitab-i-aqdas — The Kitáb-i-Aqdas/m.test(list) && /^hidden-words — The Hidden Words/m.test(list), list.split("\n")[0]])

const aqdas = await listSections({ work: "kitab-i-aqdas" })
checks.push([
  "list_sections kitab-i-aqdas",
  /^The Kitáb-i-Aqdas — Bahá’u’lláh — \d+ sections$/m.test(aqdas) && /^1 — Preface$/m.test(aqdas) && /The Kitáb-i-Aqdas \(part \d+ of \d+\)/.test(aqdas),
  aqdas.split("\n")[0],
])

const preface = await getSection({ work: "kitab-i-aqdas", section: 1 })
checks.push([
  "get_section kitab-i-aqdas 1",
  /^# The Kitáb-i-Aqdas — Preface$/m.test(preface) && /Shoghi Effendi/.test(preface) && preface.length > 2000,
  preface.split("\n")[0],
])

const hidden = await listSections({ work: "hidden-words" })
checks.push([
  "list_sections hidden-words",
  /^The Hidden Words — Bahá’u’lláh — \d+ sections$/m.test(hidden) && /From the Arabic \(part 1 of \d+\)|From the Arabic$/m.test(hidden) && /From the Persian/.test(hidden),
  hidden.split("\n")[0],
])

const search = await searchWork({ work: "hidden-words", query: "veiled", limit: 3 })
checks.push(["search_work hidden-words", /^Search "veiled" in The Hidden Words — \d+ match/.test(search) && /\[From the Arabic/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
