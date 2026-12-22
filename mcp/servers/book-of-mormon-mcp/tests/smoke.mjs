/**
 * Live smoke test against the urantia.dev scriptures API (Book of Mormon).
 */
import { getChapter, listBooks, resetCache, searchScriptures } from "../dist/api.js"

resetCache()
const checks = []

const books = listBooks()
checks.push(["list_books", /^The Book of Mormon — 15 books, 239 chapters/m.test(books) && /15\. Moroni — 10 chapters/.test(books), books.split("\n")[0]])

const chapter = await getChapter({ book: 1, chapter: 1 })
checks.push(["get_chapter 1 Nephi 1", /^# 1 Nephi 1$/m.test(chapter) && /1 Nephi 1:1 I, Nephi/.test(chapter), chapter.split("\n")[0]])

const alma = await getChapter({ book: 9, chapter: 32 })
checks.push(["get_chapter Alma 32", /^# Alma 32$/m.test(alma) && /Alma 32:1/.test(alma), alma.split("\n")[0]])

const search = await searchScriptures({ query: "Nephi", limit: 3 })
checks.push(["search_scriptures", /^Matches for "Nephi" in The Book of Mormon — showing \d+/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
