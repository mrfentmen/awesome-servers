/**
 * Live smoke test against the fawazahmed0 hadith CDN and quran.com API.
 */
import { getHadith, getTafsir, listHadithCollections, listTafsirs, resetCache, searchHadith } from "../dist/api.js"

resetCache()
const checks = []

const collections = await listHadithCollections()
checks.push(["list_hadith_collections", /bukhari — Sahih al Bukhari/.test(collections) && /muslim — Sahih Muslim/.test(collections), collections.split("\n")[0]])

const bukhari1 = await getHadith({ collection: "bukhari", number: 1 })
checks.push(["get_hadith bukhari 1", /^# Sahih al Bukhari — Hadith 1$/m.test(bukhari1) && /intentions/.test(bukhari1), bukhari1.split("\n")[0]])

const nawawi1 = await getHadith({ collection: "nawawi", number: 1 })
checks.push(["get_hadith nawawi 1", /^# Forty Hadith of an-Nawawi — Hadith 1$/m.test(nawawi1) && /Actions are/i.test(nawawi1) && /intend|intention/i.test(nawawi1), nawawi1.split("\n")[0]])

const search = await searchHadith({ query: "intentions", collection: "bukhari", limit: 3 })
checks.push(["search_hadith", /^Matches for "intentions" in Sahih al Bukhari — showing \d+/.test(search), search.split("\n")[0]])

const tafsirs = await listTafsirs()
checks.push(["list_tafsirs", /169 — Ibn Kathir \(Abridged\)/.test(tafsirs), tafsirs.split("\n")[0]])

const tafsir = await getTafsir({ verse_key: "1:1" })
checks.push(["get_tafsir 1:1", /^# Ibn Kathir \(Abridged\) — Quran 1:1$/m.test(tafsir) && /Al-Fatihah/.test(tafsir) && tafsir.length > 1000, tafsir.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
