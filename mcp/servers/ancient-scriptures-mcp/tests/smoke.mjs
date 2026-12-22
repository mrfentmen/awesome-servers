/**
 * Live smoke test against the urantia.dev scriptures API.
 */
import { getText, listTexts, resetCache, searchText } from "../dist/api.js"

resetCache()
const checks = []

const list = listTexts()
checks.push(["list_texts", /poetic-edda/.test(list) && /book-of-the-dead/.test(list) && /homeric-hymns/.test(list), list.split("\n")[0]])

const meta = await getText({ work: "poetic-edda" })
checks.push(["get_text poetic-edda (meta)", /^The Poetic Edda$/m.test(meta) && /Poems:/.test(meta), meta.split("\n")[0]])

const poem = await getText({ work: "poetic-edda", division: 1 })
checks.push(["get_text poetic-edda 1", /^# The Poetic Edda — poem 1/.test(poem) && poem.length > 300, poem.split("\n")[0]])

const dead = await getText({ work: "book-of-the-dead", division: 1 })
checks.push(["get_text book-of-the-dead 1", /^# The Egyptian Book of the Dead — chapter 1/.test(dead) && dead.length > 300, dead.split("\n")[0]])

const hesiod = await getText({ work: "hesiod", division: 1 })
checks.push(["get_text hesiod 1", /^# Hesiod: Theogony and Works and Days — poem 1/.test(hesiod) && hesiod.length > 300, hesiod.split("\n")[0]])

const search = await searchText({ query: "Othin", work: "poetic-edda", limit: 3 })
checks.push(["search_text", /^Matches for "Othin" in The Poetic Edda — showing \d+/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
