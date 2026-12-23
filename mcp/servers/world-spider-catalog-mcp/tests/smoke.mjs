/**
 * Live smoke test against the World Spider Catalog daily CSV export.
 */
import { getSpecies, listFamilies, resetCache, searchSpecies } from "../dist/api.js"

resetCache()
const checks = []

const search = await searchSpecies({ query: "Actinopus caraiba", limit: 5 })
checks.push(["search_species", /Actinopus caraiba \(Simon, 1889\) — Actinopodidae — Venezuela/.test(search), search.split("\n")[0]])

const one = await getSpecies({ id: 6625 })
checks.push(["get_species", /^# Actinopus caraiba \(Simon, 1889\)$/m.test(one) && /^Distribution: Venezuela$/m.test(one), one.split("\n")[0]])

const families = await listFamilies()
checks.push(["list_families", /World Spider Catalog families — \d+ families, \d+ entries:/.test(families) && /- Actinopodidae \(\d+ entries\)/.test(families), families.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
