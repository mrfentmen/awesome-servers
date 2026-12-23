/**
 * Live smoke test against the IAEA LiveChart data API.
 */
import { getDecayRadiation, getGammas, getGroundState, getLevels, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const gs = await getGroundState({ nuclide: "4he" })
checks.push(["get_ground_state 4he", /^# He-4 \(Z=2, N=2\) — ground state$/m.test(gs) && /^Half-life: STABLE$/m.test(gs), gs.split("\n")[0]])

const lv = await getLevels({ nuclide: "4he", limit: 3 })
checks.push(["get_levels 4he", /^# 4HE — energy levels \(\d+ total/.test(lv) && /^- #0 — /m.test(lv), lv.split("\n")[1] ?? lv.split("\n")[0]])

const gm = await getGammas({ nuclide: "60ni", limit: 3 })
checks.push(["get_gammas 60ni", /^# 60NI — gamma transitions \(\d+ total/.test(gm) && /keV — intensity/.test(gm), gm.split("\n")[1] ?? gm.split("\n")[0]])

const dr = await getDecayRadiation({ nuclide: "60co", rad_types: "g", limit: 3 })
checks.push(["get_decay_radiation 60co", /^# 60CO — decay radiation \(gamma\)/.test(dr) && /keV — intensity/.test(dr), dr.split("\n")[1] ?? dr.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
