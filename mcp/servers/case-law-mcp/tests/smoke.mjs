/**
 * Live smoke test against the Caselaw Access Project static files (static.case.law).
 */
import { getCase, listCases, listReporters, listVolumes, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const reporters = await listReporters({ query: "United States Reports" })
checks.push([
  "list_reporters",
  /^Case\.law reporters — \d+ match/.test(reporters) && /^us — U\.S\. — United States Reports/m.test(reporters),
  reporters.split("\n")[0],
])

const volumes = await listVolumes({ reporter: "us" })
checks.push(["list_volumes us", /^U\.S\. \(United States Reports\) — \d+ volumes$/m.test(volumes) && /(^|, )572(,|$)/m.test(volumes), volumes.split("\n")[0]])

const cases = await listCases({ reporter: "us", volume: 1, limit: 3 })
checks.push(["list_cases us 1", /^U\.S\. volume 1 — \d+ cases/.test(cases) && /0001-01 — Anonymous/.test(cases), cases.split("\n")[0]])

const one = await getCase({ reporter: "us", volume: 1, case: "0001-01" })
checks.push([
  "get_case us 1 0001-01",
  /^# Anonymous$/m.test(one) && /statute of frauds/.test(one) && /Source: https:\/\/static\.case\.law\/us\/1\/cases\/0001-01\.json/.test(one),
  one.split("\n")[0],
])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
