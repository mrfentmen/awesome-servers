/**
 * Live smoke test against the NIST CODATA allascii.txt table.
 */
import { getConstant, listConstants, resetCache, searchConstants } from "../dist/api.js"

resetCache()
const checks = []

const search = await searchConstants({ query: "planck", limit: 5 })
checks.push(["search_constants", /^CODATA \d{4} constants matching "planck" — \d+ total/m.test(search) && /Planck constant — 6\.626 070 15/.test(search), search.split("\n")[0]])

const one = await getConstant({ name: "Planck constant" })
checks.push(["get_constant", /^# Planck constant$/m.test(one) && /^Value: 6\.626 070 15 e-34$/m.test(one) && /^Unit: J Hz\^-1$/m.test(one), one.split("\n")[1] ?? one])

const list = await listConstants({ limit: 5, offset: 100 })
checks.push(["list_constants", /^CODATA \d{4} constants — \d+ total, showing 101-105:$/m.test(list), list.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
