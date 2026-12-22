/**
 * Live smoke test against the CPSC saferproducts.gov recall API.
 */
import { getRecall, listRecalls, resetCache, searchRecalls } from "../dist/api.js"

resetCache()
const checks = []

const recent = await listRecalls({ limit: 5 })
checks.push(["list_recalls (last 30 days)", /^CPSC recalls — \d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2} — \d+ recall/.test(recent), recent.split("\n")[0]])

const search = await searchRecalls({ query: "swing", limit: 3 })
checks.push(["search_recalls swing", /^CPSC recalls matching "swing"/.test(search) && /27137 —/.test(search), search.split("\n")[0]])

const one = await getRecall({ recall_number: "27137" })
checks.push(["get_recall 27137", /^# 27137 —/.test(one) && /^Hazards:$/m.test(one) && /^Remedies:$/m.test(one), one.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
