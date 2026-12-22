/**
 * Live smoke test against callook.info.
 */
import { callsignDistance, lookupCallsign, lookupCallsigns, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const one = await lookupCallsign({ callsign: "W1AW" })
checks.push(["lookup_callsign W1AW", /^# W1AW — VALID \(CLUB\)$/m.test(one) && /^Location: grid FN31pr/m.test(one), one.split("\n")[0]])

const batch = await lookupCallsigns({ callsigns: ["W1AW", "ZZZZZZZZ"] })
checks.push(["lookup_callsigns", /^# W1AW — VALID/m.test(batch) && /^# ZZZZZZZZ — INVALID$/m.test(batch), batch.split("\n")[0]])

const dist = await callsignDistance({ from: "W1AW", to: "W1AW" })
checks.push(["callsign_distance", /^Great-circle distance: 0\.0 km \(0\.0 mi\)$/m.test(dist) && /^Initial bearing: 0\.0° \(N\)$/m.test(dist), dist.split("\n")[2] ?? dist.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
