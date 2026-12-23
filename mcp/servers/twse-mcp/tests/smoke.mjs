/**
 * Live smoke test against Taiwan Stock Exchange open data.
 */
import {
  companyProfile,
  dailyQuotes,
  holidaySchedule,
  indexHistory,
  listCompanies,
  marginTrading,
  marketIndices,
  materialAnnouncements,
  monthlyMarketSummary,
  monthlyRevenue,
  newListings,
  stockHistory,
  stockMonthlyAverage,
  valuation,
  valuationByDate,
} from "../dist/api.js"

const checks = []
const now = new Date()
const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`
const monthCode = month.replace("-", "")
const run = async (name, fn, ok) => {
  try {
    const out = await fn()
    checks.push([name, ok(out), out.split("\n")[0]])
  } catch (e) {
    checks.push([name, false, `threw: ${e instanceof Error ? e.message : String(e)}`])
  }
}

await run("list_companies", () => listCompanies("2330", 5), (o) => /^TWSE — listed companies \(1 match for "2330"/.test(o) && /2330/.test(o))
await run("company_profile", () => companyProfile("2330"), (o) => /^TWSE — company 2330/.test(o) && /English name: TSMC/.test(o))
await run("daily_quotes", () => dailyQuotes("2330", 5), (o) => /^TWSE — daily quotes/.test(o) && /2330/.test(o))
await run("stock_history", () => stockHistory("2330", month), (o) => /^TWSE — daily trading history for 2330/.test(o) && / trading days/.test(o))
await run("stock_monthly_average", () => stockMonthlyAverage("2330", month), (o) => /^TWSE — closing prices for 2330/.test(o))
await run("valuation", () => valuation("2330", 5), (o) => /^TWSE — valuation ratios/.test(o) && /P\/E/.test(o))
await run("valuation_by_date", () => valuationByDate("2026-12-22", "2330", 5), (o) => /^TWSE — valuation on 20261222/.test(o) && /2330/.test(o))
await run("market_indices", () => marketIndices("2026-12-22"), (o) => /^TWSE — market indices on 20261222/.test(o) && /大盤|價格指數|指數/.test(o))
await run("monthly_market_summary", () => monthlyMarketSummary(month), (o) => /^TWSE — monthly market summary/.test(o) && /TAIEX/.test(o))
await run("monthly_revenue", () => monthlyRevenue("2330", 5), (o) => /^TWSE — monthly revenue/.test(o) && /2330/.test(o))
await run("material_announcements", () => materialAnnouncements(undefined, 3), (o) => /^TWSE — material announcements/.test(o))
await run("margin_trading", () => marginTrading("2330", 5), (o) => /^TWSE — margin trading/.test(o) && /2330/.test(o))
await run("new_listings", () => newListings(undefined, 3), (o) => /^TWSE — recent new listings/.test(o))
await run("holiday_schedule", () => holidaySchedule(), (o) => /^TWSE — market open\/close calendar/.test(o))
await run("index_history", () => indexHistory(), (o) => /^TWSE — TAIEX daily index history/.test(o))

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)
