/**
 * Live smoke test against the Vatican archive edition of the Catechism.
 */
import {
  getParagraph,
  getParagraphs,
  getSection,
  listSections,
  resetCache,
  searchCatechism,
} from "../dist/api.js"

resetCache()
const checks = []

const p2559 = await getParagraph({ number: 2559 })
checks.push(["get_paragraph 2559", /^CCC 2559/.test(p2559) && /raising of one's mind/.test(p2559), p2559.split("\n")[0]])

const p2077 = await getParagraph({ number: 2077 })
checks.push(["get_paragraph 2077", /^CCC 2077/.test(p2077) && /gift of the Decalogue/.test(p2077), p2077.split("\n")[0]])

const range = await getParagraphs({ start: 1, end: 3 })
checks.push(["get_paragraphs 1-3", /^CCC paragraphs 1–3 \(3\)/.test(range) && /1\. God, infinitely perfect/.test(range), range.split("\n")[0]])

const sections = await listSections({ query: "sacrament", limit: 5 })
checks.push(["list_sections (sacrament)", /Catechism sections — \d+ matching "sacrament"/.test(sections) && /CCC \d+/.test(sections), sections.split("\n")[0]])

const section = await getSection({ title: "I. The life of man - to know and love God" })
checks.push(["get_section", /^CCC section — /.test(section) && /1\. God, infinitely perfect/.test(section), section.split("\n")[0]])

const search = await searchCatechism({ query: "Eucharist", limit: 3 })
checks.push(["search_catechism", /Catechism search — "Eucharist" — \d+ matches/.test(search) && /- CCC \d+:/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
