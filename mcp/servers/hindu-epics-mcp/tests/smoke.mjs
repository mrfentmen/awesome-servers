/**
 * Live smoke test against the Wikisource MediaWiki API.
 */
import { getSection, listBooks, listScriptures, listSections, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const list = listScriptures()
checks.push(["list_scriptures", /ramayana — Ramayana/.test(list) && /mahabharata — Mahabharata/.test(list), list.split("\n")[0]])

const ramBooks = await listBooks({ scripture: "ramayana" })
checks.push(["list_books ramayana", /1 — Bāla Kāṇḍa \(Book I\) — \d+ cantos/.test(ramBooks) && /6 — Yuddha Kāṇḍa/.test(ramBooks), ramBooks.split("\n")[0]])

const ramSections = await listSections({ scripture: "ramayana", book: 1 })
checks.push(["list_sections ramayana 1", /^The Ramayana, Book 1: Bāla Kāṇḍa \(Book I\) — \d+ cantos/m.test(ramSections) && /^1 — Nárad$/m.test(ramSections), ramSections.split("\n")[0]])

const canto = await getSection({ scripture: "ramayana", book: 1, section: 1 })
checks.push(["get_section ramayana 1.1", /^# The Ramayana — Book 1 \(Bāla Kāṇḍa\), Canto 1: Nárad/m.test(canto) && /To sainted Nárad/.test(canto), canto.split("\n")[0]])

const mahaBooks = await listBooks({ scripture: "mahabharata" })
checks.push(["list_books mahabharata", /18 — Svargarohanika Parva/.test(mahaBooks), mahaBooks.split("\n")[0]])

const mahaSections = await listSections({ scripture: "mahabharata", book: 1 })
checks.push(["list_sections mahabharata 1", /^The Mahabharata, Book 1: Adi Parva — \d+ sections/m.test(mahaSections) && /^1 — Section 1$/m.test(mahaSections), mahaSections.split("\n")[0]])

const section = await getSection({ scripture: "mahabharata", book: 1, section: 1 })
checks.push(["get_section mahabharata 1.1", /^# The Mahabharata — Book 1: Adi Parva, Section 1/m.test(section) && section.length > 1000, section.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
