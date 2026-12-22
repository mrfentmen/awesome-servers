/**
 * Live smoke test against the Sefaria API (Mishneh Torah, Forbidden Foods)
 * and Open Food Facts (product labels by barcode).
 */
import { checkProduct, getText, listTopics, resetCache, searchKashrut } from "../dist/api.js"

resetCache()
const checks = []

const topics = listTopics()
checks.push(["list_topics", /^Mishneh Torah, Forbidden Foods .* — 17 chapters/.test(topics) && /17\. Kashering utensils/.test(topics), topics.split("\n")[0]])

const chapter = await getText({ ref: "1" })
checks.push(["get_text chapter 1", /^Mishneh Torah, Forbidden Foods — Chapter 1:/.test(chapter) && /^1\. /m.test(chapter), chapter.split("\n")[0]])

const halacha = await getText({ ref: "9:1" })
checks.push(["get_text 9:1", /^Mishneh Torah, Forbidden Foods 9:1 — Meat and milk/.test(halacha) && halacha.length > 150, halacha.split("\n")[0]])

const search = await searchKashrut({ query: "meat and milk", limit: 3 })
checks.push(["search_kashrut", /^Matches for "meat and milk" in Mishneh Torah, Forbidden Foods \(17 chapters, \d+ halachot\) — showing \d+/.test(search), search.split("\n")[0]])

const product = await checkProduct({ barcode: "06175700" })
checks.push(["check_product", /^Product: /.test(product) && /^Kosher label: found/.test(product.split("\n")[2] ?? ""), product.split("\n").slice(0, 3).join(" | ")])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
