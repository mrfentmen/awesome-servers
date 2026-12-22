/**
 * Live smoke test against the real Gurpurab API.
 */
import { calendarMeta, holidays, lookupDate, nanakshahiToGregorian, today, upcomingHolidays } from "../dist/api.js"

const checks = []

const t = await today()
checks.push(["today", /Gregorian \d{4}-\d{2}-\d{2} · Nanakshahi /.test(t) && /Next Gurpurab:/.test(t), t.split("\n")[0]])

const g = await lookupDate("2026-11-24")
checks.push(["lookup_date 2026-11-24", /Gregorian 2026-11-24/.test(g) && /Guru Nanak/.test(g), g.split("\n")[1] ?? g.split("\n")[0]])

const ns = await nanakshahiToGregorian(558, 9, 9)
checks.push(["nanakshahi_to_gregorian 558/9/9", /Gregorian 2026-11-24/.test(ns), ns.split("\n").slice(0, 2).join(" | ")])

const h = await holidays({ year: 558, gurupurab: true, limit: 3 })
checks.push(["holidays 558 gurpurabs", /Nanakshahi year 558 — \d+ holidays/.test(h), h.split("\n")[0]])

const up = await upcomingHolidays({ limit: 3 })
checks.push(["upcoming_holidays", /Upcoming holidays from \d{4}-\d{2}-\d{2} — 3 shown/.test(up), up.split("\n")[0]])

const meta = await calendarMeta()
checks.push(["calendar_meta", /loaded through \d{4}-\d{2}-\d{2}/.test(meta), meta])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
