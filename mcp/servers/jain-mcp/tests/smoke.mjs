/**
 * Live smoke test against the Wikisource MediaWiki API.
 */
import { getSection, listSections, listTexts, resetCache } from "../dist/api.js"

resetCache()
const checks = []
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const list = listTexts()
checks.push(["list_texts", /dravyasamgraha — Dravyasamgraha/.test(list) && /outlines-of-jainism — Outlines of Jainism/.test(list), list.split("\n")[0]])

const heartSections = listSections({ text: "heart-of-jainism" })
checks.push([
  "list_sections heart-of-jainism",
  /^The Heart of Jainism — .* — 17 sections$/m.test(heartSections) && /^1 — Chapter 1$/m.test(heartSections) && /^17 — Appendix$/m.test(heartSections),
  heartSections.split("\n")[0],
])

await wait(700)
const heart = await getSection({ text: "heart-of-jainism", section: 1 })
checks.push(["get_section heart-of-jainism 1", /^# The Heart of Jainism — Chapter 1$/m.test(heart) && heart.length > 1000, heart.split("\n")[0]])

await wait(700)
const dravya = await getSection({ text: "dravyasamgraha", section: 1 })
checks.push(["get_section dravyasamgraha 1", /^# Dravyasamgraha — /m.test(dravya) && dravya.length > 3000, dravya.split("\n")[0]])

await wait(700)
const acaranga = await getSection({ text: "acaranga-sutra", section: 1 })
checks.push([
  "get_section acaranga-sutra 1",
  /^# Âkârâṅga Sûtra — Book 1, Lecture 1: Knowledge of the Weapon$/m.test(acaranga) && acaranga.length > 3000,
  acaranga.split("\n")[0],
])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
