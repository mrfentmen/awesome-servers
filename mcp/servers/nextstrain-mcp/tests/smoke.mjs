/**
 * Live smoke test against the Nextstrain Charon API.
 */
import { getDataset, listDatasets, listTips, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const list = await listDatasets({ query: "seasonal-flu", limit: 10 })
checks.push(["list_datasets", /^Nextstrain datasets matching "seasonal-flu" — \d+ of \d+ total/m.test(list) && /- seasonal-flu\//.test(list), list.split("\n")[0]])

const prefix = "seasonal-flu/h3n2/ha/2y"
const ds = await getDataset({ prefix })
checks.push(["get_dataset", /^# .+ — seasonal-flu\/h3n2\/ha\/2y$/m.test(ds) && /^Tips: \d+$/m.test(ds) && /^Colorings \(/m.test(ds), ds.split("\n")[0]])

const tips = await listTips({ prefix, color_by: "country", limit: 3 })
checks.push(["list_tips all", /^Tips for seasonal-flu\/h3n2\/ha\/2y — \d+ matched of \d+ total, showing 1-\d+$/m.test(tips) && /^- .+ — \d{4}-\d{2}-\d{2} — country: /m.test(tips), tips.split("\n")[2] ?? tips.split("\n")[0]])

const filtered = await listTips({ prefix, color_by: "country", value: "USA", limit: 2 })
checks.push(["list_tips filtered", /country=USA\)/.test(filtered) && /country: USA/.test(filtered), filtered.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
