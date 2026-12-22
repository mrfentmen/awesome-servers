/**
 * Live smoke test against vedicscriptures.github.io (Bhagavad Gita,
 * Upanishads) and urantia.dev (Rig Veda, scripture search).
 */
import {
  getGitaChapter,
  getGitaVerse,
  getUpanishad,
  listGitaChapters,
  listUpanishads,
  readRigVeda,
  resetCache,
  searchScriptures,
} from "../dist/api.js"

resetCache()
const checks = []

const chapters = await listGitaChapters()
checks.push(["list_gita_chapters", /^Bhagavad Gita — 18 chapters, \d+ verses/.test(chapters), chapters.split("\n")[0]])

const chapter = await getGitaChapter({ chapter: 2 })
checks.push(["get_gita_chapter 2", /^# Chapter 2: /.test(chapter), chapter.split("\n")[0]])

const verse = await getGitaVerse({ chapter: 2, verse: 47 })
checks.push(["get_gita_verse 2:47", /^Bhagavad Gita 2:47/.test(verse) && /Sanskrit:/.test(verse) && /English translations:/.test(verse), verse.split("\n")[0]])

const upanishads = await listUpanishads()
checks.push(["list_upanishads", /^Upanishads — 108 works/.test(upanishads), upanishads.split("\n")[0]])

const mantra = await getUpanishad({ work: "isha", mantra: 1 })
checks.push(["get_upanishad isha 1", /^Isha Upanishad — Mantra 1/.test(mantra) && /IAST:/.test(mantra), mantra.split("\n")[0]])

const hymn = await readRigVeda({ book: 1, hymn: 1 })
checks.push(["read_rig_veda 1.1", /^# The Hymns of the Rigveda — Book 1/.test(hymn) && /RV 1\.1\.1/.test(hymn), hymn.split("\n")[0]])

const search = await searchScriptures({ query: "fire", text: "rig-veda", limit: 2 })
checks.push(["search_scriptures", /^Matches for "fire" in the Rig Veda — showing \d+/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
