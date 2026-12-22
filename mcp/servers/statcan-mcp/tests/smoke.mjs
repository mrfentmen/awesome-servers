/**
 * Live smoke test against the Statistics Canada WDS API.
 */
import { getCubeMetadata, getSeriesData, resetCache, searchCubes } from "../dist/api.js"

resetCache()
const checks = []

const cubes = await searchCubes({ query: "Consumer Price Index", limit: 5 })
const productId = Number(cubes.match(/^(\d+) — /m)?.[1] ?? 0)
checks.push(["search_cubes CPI", /^StatCan cubes — \d+ match/.test(cubes) && productId > 0, cubes.split("\n")[0]])

let meta = ""
if (productId) meta = await getCubeMetadata({ product_id: productId })
checks.push(["get_cube_metadata", /^# \d+ — /.test(meta) && /^Dimensions \(\d+\):$/m.test(meta), meta.split("\n")[0] || "(no id)"])

const series = await getSeriesData({ vector_ids: [41690973], latest_n: 2 })
checks.push(["get_series_data", /^Vector 41690973 \(cube \d+\) — \d+ points$/m.test(series) && /^- \d{4}-\d{2}-\d{2}: /m.test(series), series.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
