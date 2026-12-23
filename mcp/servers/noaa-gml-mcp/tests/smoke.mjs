/**
 * Live smoke test against NOAA GML greenhouse gas trend files.
 */
import { annual, latest, listGases, monthly, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const list = await listGases()
checks.push(["list_gases", /co2 — .*latest monthly \d{4}-\d{2} \d+\.\d+ ppm/.test(list) && /sf6 — /.test(list), list.split("\n")[2]])

const co2 = await latest({ gas: "co2" })
checks.push(["latest co2", /^Latest monthly: \d{4}-\d{2} — \d+\.\d+ ppm/m.test(co2) && /Latest annual mean: \d{4}/.test(co2), co2.split("\n")[1]])

const months = await monthly({ gas: "ch4", months: 3 })
checks.push(["monthly ch4", /Showing last 3 of \d+ months/.test(months) && /^- \d{4}-\d{2} — \d+\.\d+ ppb/m.test(months), months.split("\n")[1]])

const years = await annual({ gas: "n2o", years: 3 })
checks.push(["annual n2o", /Showing last 3 of \d+ years/.test(years) && /^- \d{4} — \d+\.\d+ ppb/m.test(years), years.split("\n")[1]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
