/**
 * Live smoke test against the USDA FSIS recall API.
 */
import { getRecall, listRecalls, resetCache, searchRecalls } from "../dist/api.js"

resetCache()
const checks = []

const list = await listRecalls({ limit: 2 })
const firstNumber = list.match(/^- ([A-Za-z0-9-]+) — /m)?.[1] ?? ""
checks.push(["list_recalls", /^FSIS recalls — \d+ matches? of \d+/m.test(list) && firstNumber.length > 0, list.split("\n")[0]])

let detail = ""
if (firstNumber) detail = await getRecall({ recall_number: firstNumber })
checks.push(["get_recall", /^# /.test(detail) && /^Recall number: /m.test(detail), detail.split("\n")[0] || "(no recall)"])

const search = await searchRecalls({ query: "listeria", limit: 2 })
checks.push(["search_recalls", /^FSIS recalls matching "listeria" — \d+ of \d+/m.test(search) || /^No FSIS recalls mention "listeria"/.test(search), search.split("\n")[0]])

let failed = 0
for (const [name, ok, detailText] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detailText}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
