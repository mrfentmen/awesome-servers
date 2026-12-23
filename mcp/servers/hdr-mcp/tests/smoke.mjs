/**
 * Live smoke test against the UNDP HDR composite indices CSV.
 */
import { countryProfile, indicatorTrend, listIndicators, ranking } from "../dist/api.js"

const checks = []

const ind = await listIndicators()
checks.push(["list_indicators", /^UN Human Development Report — indicators/.test(ind) && /- hdi:/.test(ind), ind.split("\n")[0]])

const no = await countryProfile("Norway")
checks.push(["country_profile", /^UN Human Development Report — Norway \(NOR\)/.test(no) && /^HDI: /m.test(no), no.split("\n").find((l) => l.startsWith("HDI:")) ?? no.split("\n")[0]])

const trend = await indicatorTrend("Kenya")
checks.push(["indicator_trend", /^UN Human Development Report — Kenya/.test(trend) && /- 2022: /.test(trend), trend.split("\n")[0]])

const top = await ranking(2022, "hdi", 5)
checks.push(["ranking", /^UN Human Development Report — top 5 countries/.test(top) && /- 1\. /.test(top), top.split("\n")[1] ?? top.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
