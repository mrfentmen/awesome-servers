/**
 * Live smoke test against the UN/LOCODE CSV mirror.
 */
import { lookupCode, searchPlaces } from "../dist/api.js"

const checks = []

const nyc = await lookupCode("USNYC")
checks.push(["lookup_code", /^UN\/LOCODE — USNYC: New York/.test(nyc) && /^Coordinates: /m.test(nyc), nyc.split("\n")[0]])

const places = await searchPlaces("Rotterdam", "NL", 5)
checks.push(["search_places", /^UN\/LOCODE — places in NL matching "Rotterdam"/.test(places) && /NLRTM/.test(places), places.split("\n")[1] ?? places.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
