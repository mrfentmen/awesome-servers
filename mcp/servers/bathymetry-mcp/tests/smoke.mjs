/**
 * Live smoke test against EMODnet Bathymetry WMS.
 */
import { depthAt, depthAtMany, depthTransect, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const sea = await depthAt({ lat: 45, lon: -5 })
checks.push(["depth_at sea", /depth [\d.]+ m below sea level/.test(sea), sea.split("\n")[2] ?? sea.split("\n")[0]])

const land = await depthAt({ lat: 52, lon: -5 })
checks.push(["depth_at land", /elevation [\d.]+ m above sea level/.test(land), land.split("\n")[2] ?? land.split("\n")[0]])

const many = await depthAtMany({ points: [{ lat: 60, lon: 0 }, { lat: 52, lon: -5 }] })
checks.push(["depth_at_many", /2 points/.test(many) && /depth/.test(many) && /elevation/.test(many), many.split("\n")[0]])

const transect = await depthTransect({ start_lat: 45, start_lon: -5, end_lat: 60, end_lon: 0, samples: 3 })
const sampleLines = transect.split("\n").filter((l) => /^\d+\. /.test(l))
checks.push(["depth_transect", sampleLines.length === 3 && /depth/.test(transect), transect.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
