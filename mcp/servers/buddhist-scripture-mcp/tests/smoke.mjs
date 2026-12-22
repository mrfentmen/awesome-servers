/**
 * Live smoke test against urantia.dev (Dhammapada) and SuttaCentral.
 */
import {
  getDhammapadaChapter,
  getSutta,
  listCollections,
  listDhammapadaChapters,
  listSuttas,
  resetCache,
  searchDhammapada,
} from "../dist/api.js"

resetCache()
const checks = []

const collections = listCollections()
checks.push(["list_collections", /dn — Dīgha Nikāya/.test(collections) && /dhp — Dhammapada/.test(collections), collections.split("\n")[0]])

const suttas = await listSuttas({ collection: "dn", limit: 5 })
checks.push(["list_suttas dn", /Dīgha Nikāya \(dn\).*Showing 1–5/.test(suttas) && /dn1 — DN 1/.test(suttas), suttas.split("\n")[0]])

const sutta = await getSutta({ uid: "dhp1-20" })
checks.push(["get_sutta dhp1-20", /^# Dhp 1–20/.test(sutta) && /Intention is the leader/.test(sutta), sutta.split("\n")[0]])

const chapters = await listDhammapadaChapters()
checks.push(["list_dhammapada_chapters", /26 chapters/.test(chapters), chapters.split("\n")[0]])

const chapter = await getDhammapadaChapter({ chapter: 1 })
checks.push(["get_dhammapada_chapter 1", /^# The Dhammapada — chapter 1/.test(chapter) && chapter.length > 300, chapter.split("\n")[0]])

const search = await searchDhammapada({ query: "anger", limit: 3 })
checks.push(["search_dhammapada", /^Matches for "anger" in The Dhammapada — showing \d+/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
