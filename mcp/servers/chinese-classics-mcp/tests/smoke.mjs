/**
 * Live smoke test against the urantia.dev scriptures API.
 */
import { getText, listTexts, resetCache, searchText } from "../dist/api.js"

resetCache()
const checks = []

const list = listTexts()
checks.push(["list_texts", /tao-te-ching/.test(list) && /shu-king/.test(list), list.split("\n")[0]])

const chapter = await getText({ work: "tao-te-ching", division: 1 })
checks.push(["get_text tao-te-ching 1", /^# The Tao Te Ching — chapter 1/.test(chapter) && /TTC 1\.1/.test(chapter), chapter.split("\n")[0]])

const analects = await getText({ work: "analects", division: 1 })
checks.push(["get_text analects 1", /^# The Analects of Confucius — book 1/.test(analects) && /Analects 1\.1/.test(analects), analects.split("\n")[0]])

const search = await searchText({ query: "water", work: "tao-te-ching", limit: 3 })
checks.push(["search_text", /^Matches for "water" in The Tao Te Ching — showing \d+/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
