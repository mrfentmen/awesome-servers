/**
 * Live smoke test against the Our World in Data CPI CSV.
 */
import { countryScores, countryTrend, ranking } from "../dist/api.js"

const checks = []

const nz = await countryScores("New Zealand")
checks.push(["country_scores", /^CPI \(Transparency International\) — New Zealand/.test(nz) && /Score: \d+ \/ 100/.test(nz), nz.split("\n").pop()])

const trend = await countryTrend("Denmark")
checks.push(["country_trend", /^CPI \(Transparency International\) — Denmark/.test(trend) && /- 2024: \d+/.test(trend), trend.split("\n")[0]])

const top = await ranking(2024, 5)
checks.push(["ranking", /^CPI \(Transparency International\) — top 5 countries in 2024/.test(top) && /- 1\. /.test(top), top.split("\n")[1] ?? top.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
