/**
 * Live smoke test against the ASX listed companies directory CSV.
 */
import { getCompany, listCompanies, listIndustryGroups, searchCompanies } from "../dist/api.js"

const checks = []
const run = async (name, fn, ok) => {
  try {
    const out = await fn()
    checks.push([name, ok(out), out.split("\n")[0]])
  } catch (e) {
    checks.push([name, false, `threw: ${e instanceof Error ? e.message : String(e)}`])
  }
}

await run("list_companies", () => listCompanies(5), (o) => /^ASX — listed companies \(\d+/.test(o) && /^- \S+ — /m.test(o))
await run("search_companies", () => searchCompanies("bhp", 3), (o) => /^ASX — listed companies matching "bhp"/.test(o) && /\bBHP\b/.test(o))
await run("get_company", () => getCompany("BHP"), (o) => /^ASX — company BHP/.test(o) && /GICS industry group:/.test(o))
await run("list_industry_groups", () => listIndustryGroups(), (o) => /^ASX — GICS industry groups \(/.test(o) && /- .+: \d+ compan/.test(o))

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
