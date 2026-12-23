/**
 * Live smoke test against api.iea.org/stats.
 */
import { energyData, listSeries } from "../dist/api.js"

const checks = []

const series = listSeries()
checks.push(["list_series", /^IEA — available statistical series/.test(series) && /BALANCES/.test(series), series.split("\n")[0]])

const bal = await energyData("BALANCES", "USA", 2022, 2023, undefined, undefined, 5)
checks.push(["energy_data", /^IEA — BALANCES for USA \(2022–2023\)/.test(bal) && /TJ|Mtoe|GJ/.test(bal), bal.split("\n")[0]])

const co2 = await energyData("CO2", "USA", 2022, 2022, undefined, undefined, 5)
checks.push(["energy_data (CO2)", /^IEA — CO2 for USA \(2022–2022\)/.test(co2) && /^- \d{4} \|/m.test(co2), co2.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
