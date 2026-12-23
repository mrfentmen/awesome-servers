/**
 * Live smoke test against IAEA PRIS public JSON endpoints.
 */
import { listCountries, listReactors, reactorDetails } from "../dist/api.js"

const checks = []

const countries = await listCountries()
checks.push(["list_countries", /^IAEA PRIS — countries with power reactors/.test(countries) && /- US:/.test(countries), countries.split("\n")[0]])

const reactors = await listReactors("US", "Operational", 5)
checks.push(["list_reactors", /^IAEA PRIS — reactors in United States of America/.test(reactors) && /net \d+ MW/.test(reactors), reactors.split("\n")[0]])

const first = await reactorDetails("US", 652)
checks.push(["reactor_details", /^IAEA PRIS — /.test(first) && /^Status: /m.test(first), first.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
