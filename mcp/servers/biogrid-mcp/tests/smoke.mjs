/**
 * Live smoke test against the BioGRID REST API.
 * Runs only when BIOGRID_API_KEY is set.
 */
import { apiVersion, listOrganisms, searchInteractions } from "../dist/api.js"

if (!process.env.BIOGRID_API_KEY) {
  console.log("SKIP biogrid-mcp smoke: BIOGRID_API_KEY is not set")
  process.exit(0)
}

const checks = []

const inter = await searchInteractions({ gene: "TP53", organism: "9606", limit: 3 })
checks.push(["search_interactions", /^BioGRID — /.test(inter) && inter.includes("TP53"), inter.split("\n")[0]])

const orgs = await listOrganisms("Homo sapiens", 5)
checks.push(["list_organisms", /^BioGRID — supported organisms/.test(orgs) && /^- 9606: Homo sapiens$/m.test(orgs), orgs.split("\n")[1] || orgs.split("\n")[0]])

const version = await apiVersion()
checks.push(["api_version", /^BioGRID REST — /.test(version), version])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
