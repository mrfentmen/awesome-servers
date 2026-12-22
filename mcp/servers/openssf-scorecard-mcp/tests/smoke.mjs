/**
 * Live smoke test against the OpenSSF Scorecard API.
 */
import { compareRepos, getCheck, getScorecard, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const sc = await getScorecard({ repo: "expressjs/express" })
checks.push(["get_scorecard expressjs/express", /^# OpenSSF Scorecard — github\.com\/expressjs\/express$/m.test(sc) && /^Score: [\d.]+ \/ 10$/m.test(sc), sc.split("\n")[1] ?? sc.split("\n")[0]])

const one = await getCheck({ repo: "expressjs/express", check: "Code-Review" })
checks.push(["get_check Code-Review", /^# Code-Review — github\.com\/expressjs\/express$/m.test(one) && /^Score: -?\d+\/10$/m.test(one), one.split("\n")[0]])

let cmp = ""
try {
  cmp = await compareRepos({ repos: ["expressjs/express", "facebook/react"] })
} catch (e) {
  cmp = String(e)
}
checks.push(["compare_repos", /^OpenSSF Scorecard comparison — 2 repos$/m.test(cmp), cmp.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
