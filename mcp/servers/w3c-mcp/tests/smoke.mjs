/**
 * Live smoke test against the W3C TR index and report pages.
 */
import { getSpec, listSpecs, resetCache, searchSpec } from "../dist/api.js"

resetCache()
const checks = []

const list = await listSpecs({ query: "WCAG22", limit: 5 })
checks.push(["list_specs WCAG22", /^W3C technical reports — \d+ match/.test(list) && /^WCAG22 — Web Content Accessibility Guidelines \(WCAG\) 2\.2 — Standard/m.test(list), list.split("\n")[0]])

const spec = await getSpec({ spec: "WCAG22" })
checks.push(["get_spec WCAG22", /^# Web Content Accessibility Guidelines \(WCAG\) 2\.2$/m.test(spec) && /^Status: Standard$/m.test(spec) && /^URL: https:\/\/www\.w3\.org\/TR\/WCAG22\/$/m.test(spec), spec.split("\n")[0]])

const hit = await searchSpec({ spec: "WCAG22", query: "contrast" })
const matchLines = hit.split("\n").filter((l) => /^\d+\. /.test(l))
checks.push(["search_spec contrast", /\d+ match/.test(hit) && matchLines.length > 0, hit.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
