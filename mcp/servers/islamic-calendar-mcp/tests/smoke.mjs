/**
 * Live smoke test against the AlAdhan API.
 */
import {
  asmaAlHusna,
  gregorianToHijri,
  hijriMonth,
  hijriToGregorian,
  islamicHolidays,
  qibla,
  resetCache,
} from "../dist/api.js"

resetCache()
const checks = []

const g2h = await gregorianToHijri({ date: "2026-12-21" })
checks.push(["gregorian_to_hijri", /Hijri: 12 Rajab 1448 AH/.test(g2h), g2h.split("\n")[2] ?? g2h.split("\n")[0]])

const h2g = await hijriToGregorian({ day: 1, month: 10, year: 1448 })
checks.push(["hijri_to_gregorian", /Gregorian: .*2027/.test(h2g), h2g.split("\n")[2] ?? h2g.split("\n")[0]])

const holidays = await islamicHolidays({ year: 1448 })
checks.push(["islamic_holidays", /Islamic holidays — Hijri year 1448 AH \(9\)/.test(holidays) && /Eid al-Fitr/.test(holidays), holidays.split("\n")[0]])

const month = await hijriMonth({ year: 1448, month: 9 })
checks.push(["hijri_month", /Hijri month — Rama/.test(month) && /\d+ days/.test(month), month.split("\n")[0]])

const q = await qibla({ latitude: 51.5074, longitude: -0.1278 })
checks.push(["qibla", /Bearing: 118\.\d+°/.test(q), q.split("\n")[2] ?? q.split("\n")[0]])

const name = await asmaAlHusna({ number: 1 })
checks.push(["asma_al_husna", /Name 1: Ar Rahmaan/.test(name), name.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
