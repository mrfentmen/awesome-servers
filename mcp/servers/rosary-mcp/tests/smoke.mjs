/**
 * Smoke test for rosary-mcp. All content is local, so this checks the
 * real data and formatting without the network.
 */
import { dailyMysteries, getMysteries, getPrayer, listPrayers, rosaryGuide } from "../dist/api.js"

const checks = []

const day = dailyMysteries({ date: "2026-12-21" })
checks.push(["daily_mysteries", /^Mysteries for Monday, 21 December 2026 — Joyful Mysteries/.test(day) && /Annunciation/.test(day), day.split("\n")[0]])

const joyful = getMysteries({ set: "joyful" })
checks.push(["get_mysteries", /^Joyful Mysteries — 5 mysteries/.test(joyful) && (joyful.match(/^\d\. /gm) ?? []).length === 5, joyful.split("\n")[0]])

const prayer = getPrayer({ name: "Hail Mary" })
checks.push(["get_prayer", /^Hail Mary\n\nHail Mary, full of grace/.test(prayer), prayer.split("\n")[0]])

const guide = rosaryGuide({ set: "sorrowful" })
checks.push(["rosary_guide", /^Sorrowful Mysteries — full rosary/.test(guide) && (guide.match(/Ten Hail Marys/g) ?? []).length === 5, guide.split("\n")[0]])

const list = listPrayers()
checks.push(["list_prayers", /Rosary prayers/.test(list) && /Glorious Mysteries/.test(list), list.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
