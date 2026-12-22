/**
 * Live smoke test against urantia.dev (Shinto texts) and OpenStreetMap
 * (Overpass + Nominatim) for shrine lookup.
 */
import { findShrines, getText, listTexts, resetCache, searchShrines, searchText } from "../dist/api.js"

resetCache()
const checks = []

const list = listTexts()
checks.push(["list_texts", /kojiki/.test(list) && /shinto-oracles/.test(list), list.split("\n")[0]])

const section = await getText({ work: "kojiki", division: 1 })
checks.push(["get_text kojiki 1", /^# Kojiki: Records of Ancient Matters — section 1/.test(section) && /Kojiki 1\.1/.test(section), section.split("\n")[0]])

const oracles = await getText({ work: "shinto-oracles" })
checks.push(["get_text shinto-oracles", /^# Shinto Oracles/.test(oracles) && /Oracle \d+/.test(oracles), oracles.split("\n")[0]])

const search = await searchText({ query: "deities", work: "kojiki", limit: 3 })
checks.push(["search_text", /^Matches for "deities" in Kojiki: Records of Ancient Matters — showing \d+/.test(search), search.split("\n")[0]])

const nearby = await findShrines({ lat: 34.9671, lon: 135.7727, radius_m: 1500, limit: 5 })
checks.push(["find_shrines", /^Shinto shrines within 1500 m/.test(nearby) && /openstreetmap\.org/.test(nearby), nearby.split("\n")[0]])

const place = await searchShrines({ place: "Fushimi Inari, Kyoto", radius_m: 1500, limit: 5 })
checks.push(["search_shrines", /^Around /.test(place) && /openstreetmap\.org/.test(place), place.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
