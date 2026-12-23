/**
 * Live smoke test against the data.gov.tw API v2.
 */
import { getDataset, searchDatasets } from "../dist/api.js"

const checks = []

const list = await searchDatasets("空氣", 1, 3)
checks.push(["search_datasets", /^data\.gov\.tw — datasets matching "空氣"/.test(list) && /- \d+: /.test(list), list.split("\n")[0]])

const detail = await getDataset("179624")
checks.push(["get_dataset", /^data\.gov\.tw — .+ \(id 179624\)$/m.test(detail) && /^Resources \(/m.test(detail), detail.split("\n")[0]])

let failed = 0
for (const [name, ok, detailText] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detailText}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
