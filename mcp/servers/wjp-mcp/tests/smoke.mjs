/**
 * Live smoke test against the World Bank Data360 WJP Rule of Law CSV.
 */
import { countryScores, countryTrend, listIndicators, ranking } from "../dist/api.js"

const checks = []

const ind = await listIndicators()
checks.push(["list_indicators", /^WJP Rule of Law Index — indicators/.test(ind) && /WJP_ROL_OVRL/.test(ind), ind.split("\n")[0]])

const nz = await countryScores("New Zealand")
checks.push(["country_scores", /^WJP Rule of Law Index — New Zealand/.test(nz) && /Overall Score: /.test(nz), nz.split("\n").slice(0, 2).join(" | ")])

const trend = await countryTrend("Denmark")
checks.push(["country_trend", /^WJP Rule of Law Index — Denmark/.test(trend) && /- \d{4}: \d/.test(trend), trend.split("\n")[0]])

const top = await ranking(2025, "WJP_ROL_OVRL", 5)
checks.push(["ranking", /^WJP Rule of Law Index — top 5 countries/.test(top) && /- 1\. /.test(top), top.split("\n")[1] ?? top.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
