/**
 * Live smoke test against Ireland's open data portal (data.gov.ie CKAN API).
 */
import {
  datastoreQuery,
  getDataset,
  getOrganization,
  listOrganizations,
  portalStatus,
  searchDatasets,
  searchResources,
} from "../dist/api.js"

const checks = []
const run = async (name, fn, ok) => {
  try {
    const out = await fn()
    checks.push([name, ok(out), out.split("\n")[0]])
  } catch (e) {
    checks.push([name, false, `threw: ${e instanceof Error ? e.message : String(e)}`])
  }
}

let datasetName = null
await run("search_datasets", async () => {
  const out = await searchDatasets("air quality", 3)
  const m = out.match(/^- ([A-Za-z0-9._:-]+) — /m)
  if (m) datasetName = m[1]
  return out
}, (o) => /^data\.gov\.ie — \d+ datasets? match "air quality"/.test(o))

await run("get_dataset", () => getDataset(datasetName ?? "valuation-office-api"), (o) => /^data\.gov\.ie — dataset /.test(o) && /resources \(/.test(o))

let orgName = null
await run("list_organizations", async () => {
  const out = await listOrganizations(undefined, 3)
  const m = out.match(/^- (\S+) /m)
  if (m) orgName = m[1]
  return out
}, (o) => /^data\.gov\.ie — \d+ organizations?, sorted by dataset count/.test(o))
await run("get_organization", () => getOrganization(orgName ?? "environmental-protection-agency"), (o) => /^data\.gov\.ie — organization /.test(o) && /datasets:/.test(o))

const datastoreIds = []
await run("search_resources", async () => {
  const out = await searchResources("beef", 20)
  for (const m of out.matchAll(/\(datastore: yes\).*\(resource ([0-9a-f-]{36})\)/g)) datastoreIds.push(m[1])
  return out
}, (o) => /^data\.gov\.ie — \d+ resources? match "beef"/.test(o))
let datastoreError = null
await run("datastore_query", async () => {
  for (const id of [...datastoreIds, "5ffe0ef1-9341-4e48-b30e-b97d87608d3a"]) {
    try {
      return await datastoreQuery(id, 2)
    } catch (e) {
      datastoreError = e instanceof Error ? e.message : String(e)
    }
  }
  throw new Error(datastoreError ?? "no datastore resource found")
}, (o) => /^data\.gov\.ie — datastore rows for resource /.test(o) && /total \d+/.test(o))
await run("portal_status", () => portalStatus(), (o) => /^data\.gov\.ie — portal status/.test(o) && /datasets: \d+/.test(o))

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
