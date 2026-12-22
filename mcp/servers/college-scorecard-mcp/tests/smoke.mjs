/**
 * Live smoke test against the US Department of Education College Scorecard API.
 */
import { compareSchools, getSchool, resetCache, searchSchools } from "../dist/api.js"

resetCache()
const checks = []

const search = await searchSchools({ name: "Harvard" })
checks.push(["search_schools name", /Harvard University/.test(search) && /\b166027\b/.test(search), search.split("\n")[0]])

const state = await searchSchools({ state: "RI", limit: 5 })
checks.push(["search_schools state", /^College Scorecard — \d+ schools match state RI/.test(state), state.split("\n")[0]])

const school = await getSchool({ id: 166027 })
checks.push(["get_school 166027", /^# Harvard University/.test(school) && /Median earnings 10 years after entry/.test(school), school.split("\n")[0]])

const cmp = await compareSchools({ ids: [166027, 217156] })
checks.push(["compare_schools", /comparison — 2 schools/.test(cmp) && /Brown University/.test(cmp), cmp.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
