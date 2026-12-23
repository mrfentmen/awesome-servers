/**
 * Live smoke test against the UN World Population Prospects Data Portal API.
 * population_data runs only when UN_POPULATION_TOKEN is set.
 */
import { listIndicators, listLocations, populationData } from "../dist/api.js"

const checks = []

const ind = await listIndicators("population", 5)
checks.push(["list_indicators", /^UN World Population Prospects — indicators/.test(ind) && /^- 49:/m.test(ind), ind.split("\n")[0]])

const loc = await listLocations("Afghanistan", 5)
checks.push(["list_locations", /^UN World Population Prospects — locations/.test(loc) && /^- 4: Afghanistan/m.test(loc), loc.split("\n")[0]])

if (process.env.UN_POPULATION_TOKEN) {
  const data = await populationData({ indicators: "49", locations: "4", startYear: 2020, endYear: 2021, pageSize: 5 })
  checks.push(["population_data", /^UN WPP —/.test(data) && /^- (2020|2021)/m.test(data), data.split("\n")[0]])
} else {
  console.log("SKIP population_data: UN_POPULATION_TOKEN is not set")
}

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
