/**
 * Live smoke test for US Census EITS New Residential Construction (resconst).
 * Runs only when CENSUS_API_KEY is set.
 */
import { listDataTypes, residentialConstruction } from "../dist/api.js"

if (!process.env.CENSUS_API_KEY) {
  console.log("SKIP census-building-permits-mcp smoke: CENSUS_API_KEY is not set")
  process.exit(0)
}

const checks = []

const rows = await residentialConstruction({ time: "2024", limit: 5 })
checks.push(["residential_construction (2024)", /^US Census EITS New Residential Construction — /.test(rows) && /^- /m.test(rows), rows.split("\n")[0]])

const codes = await listDataTypes("2024", 5)
checks.push(["list_data_types (2024)", /^US Census EITS New Residential Construction — codes/.test(codes) && /^- /m.test(codes), codes.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
