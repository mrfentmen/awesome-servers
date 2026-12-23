/**
 * Live smoke test for the US Census ACS 5-year API.
 * list_variables is keyless; data tools run only when CENSUS_API_KEY is set.
 */
import { getAcsData, listVariables, stateProfile } from "../dist/api.js"

const checks = []

const vars = await listVariables("Total Population", 5, 2023)
checks.push(["list_variables", /^US Census ACS 5-year 2023 — variables/.test(vars) && /B01003_001E/.test(vars), vars.split("\n")[1] || vars.split("\n")[0]])

if (process.env.CENSUS_API_KEY) {
  const data = await getAcsData({ variables: ["NAME", "B01001_001E"], forClause: "state:06", year: 2023 })
  checks.push(["get_acs_data (California)", /^US Census ACS 5-year 2023 — /m.test(data) && /California/.test(data), data.split("\n")[0]])

  const profile = await stateProfile("06", 2023)
  checks.push(["state_profile (California)", /^US Census ACS 5-year 2023 — California \(state 06\)/m.test(profile), profile.split("\n")[0]])
} else {
  console.log("SKIP get_acs_data, state_profile: CENSUS_API_KEY is not set")
}

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
