/**
 * Live smoke test against the PDG API (rate limit: fewer than 2 requests per second).
 */
import { getInfo, getListing, getSummary, resetCache, searchParticles } from "../dist/api.js"

resetCache()
const checks = []

const info = await getInfo()
checks.push(["get_info", /^Particle Data Group API — edition \d{4}$/m.test(info) && /^License: /m.test(info), info.split("\n")[0]])

const search = await searchParticles({ query: "higgs" })
checks.push(["search_particles", /S126 — H — Higgs boson/.test(search), search.split("\n")[2] ?? search.split("\n")[0]])

await new Promise((r) => setTimeout(r, 700))
const sum = await getSummary({ pdgid: "S126M" })
checks.push(["get_summary S126M", /^# H MASS — S126M \(edition \d{4}\)$/m.test(sum) && /^- OUR AVERAGE: 125\.1\d/m.test(sum), sum.split("\n")[2] ?? sum.split("\n")[0]])

await new Promise((r) => setTimeout(r, 700))
const pion = await getSummary({ pdgid: "S008" })
checks.push(["get_summary S008", /^Properties:$/m.test(pion) && /^Branching fractions:$/m.test(pion) && /S008M — pi\+- MASS/.test(pion), pion.split("\n")[0]])

await new Promise((r) => setTimeout(r, 700))
const listing = await getListing({ pdgid: "S126M", limit: 2 })
checks.push(["get_listing S126M", /^# Listings for S126M — H MASS \(edition \d{4}\) — \d+ measurement\(s\)/.test(listing) && /^1\. /m.test(listing), listing.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
