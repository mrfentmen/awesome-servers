/**
 * Live smoke test against the Sefaria API.
 */
import { findPrayer, getPrayer, listSections, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const sections = await listSections({ siddur: "ashkenaz" })
checks.push(["list_siddur_sections", /^Siddur Ashkenaz — \d+ prayers/.test(sections) && /- Weekday/.test(sections), sections.split("\n")[0]])

const found = await findPrayer({ query: "modeh ani", siddur: "ashkenaz", limit: 3 })
const ref = found.split("\n").find((l) => l.startsWith("- "))?.slice(2) ?? ""
checks.push(["find_prayer", /^Prayers matching "modeh ani" in Siddur Ashkenaz — showing \d+/.test(found) && ref.length > 0, ref || found.split("\n")[0]])

const prayer = await getPrayer({ ref })
checks.push(["get_prayer", /^# /.test(prayer) && /Hebrew:/.test(prayer) && /English:/.test(prayer), prayer.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
