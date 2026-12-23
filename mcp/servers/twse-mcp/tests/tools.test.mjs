import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  companyProfile,
  dailyQuotes,
  formatTime,
  holidaySchedule,
  indexHistory,
  listCompanies,
  marginTrading,
  marketIndices,
  materialAnnouncements,
  monthlyMarketSummary,
  monthlyRevenue,
  newListings,
  rocSlashToIso,
  rocToIso,
  stockHistory,
  stockMonthlyAverage,
  toYyyymm,
  toYyyymmdd,
  valuation,
  valuationByDate,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const COMPANIES = [
  {
    出表日期: "1151222",
    公司代號: "2330",
    公司名稱: "台灣積體電路製造股份有限公司",
    公司簡稱: "台積電",
    外國企業註冊地國: "－ ",
    產業別: "24",
    住址: "新竹市力行六路8號",
    董事長: "魏哲家",
    總經理: "總經理",
    發言人: "黃仁昭",
    發言人職稱: "資深副總經理暨財務長",
    總機電話: "(03)563-6688",
    成立日期: "19870221",
    上市日期: "19940905",
    實收資本額: "259300000000",
    已發行普通股數或TDR原股發行股數: "25930000000",
    股票過戶機構: "中國信託商業銀行代理部",
    簽證會計師事務所: "勤業眾信聯合會計師事務所",
    英文簡稱: "TSMC",
    網址: "https://www.tsmc.com",
    電子郵件信箱: "ir@tsmc.com",
  },
  { 公司代號: "1101", 公司簡稱: "台泥", 公司名稱: "臺灣水泥股份有限公司", 產業別: "01", 上市日期: "19620209" },
]

const QUOTES = [
  {
    Date: "1151222",
    Code: "2330",
    Name: "台積電",
    TradeVolume: "40249937",
    TradeValue: "92405821913",
    OpeningPrice: "2270.00",
    HighestPrice: "2335.00",
    LowestPrice: "2270.00",
    ClosingPrice: "2280.00",
    Change: "0.00",
    Transaction: "104751",
  },
]

const STOCK_DAY = {
  stat: "OK",
  date: "20261201",
  title: "115年12月 2330 台積電 各日成交資訊",
  fields: ["日期", "成交股數", "成交金額", "開盤價", "最高價", "最低價", "收盤價", "漲跌價差", "成交筆數", "註記"],
  data: [["115/12/01", "40,249,937", "92,405,821,913", "2,270.00", "2,335.00", "2,270.00", "2,280.00", " 0.00", "104,751", ""]],
}

const STOCK_DAY_AVG = {
  stat: "OK",
  date: "20261201",
  title: "115年12月 2330 台積電 日收盤價及月平均收盤價",
  fields: ["日期", "收盤價"],
  data: [
    ["115/12/01", "2,280.00"],
    ["115/12/02", "2,310.00"],
  ],
}

const BWIBBU_ALL = [{ Date: "1151222", Code: "2330", Name: "台積電", PEratio: "24.50", DividendYield: "2.10", PBratio: "7.20" }]

const BWIBBU_D = {
  stat: "OK",
  date: "20261222",
  title: "115年12月22日 個股日本益比、殖利率及股價淨值比",
  fields: ["證券代號", "證券名稱", "收盤價", "殖利率(%)", "股利年度", "本益比", "股價淨值比", "財報年/季"],
  data: [["2330", "台積電", "2,280.00", "2.10", 114, "24.50", "7.20", "115/3"]],
}

const MI_INDEX = {
  stat: "OK",
  date: "20261222",
  title: "115年12月22日 大盤統計資訊",
  tables: [
    {
      title: "115年12月22日 價格指數(臺灣證券交易所)",
      fields: ["指數", "收盤指數", "漲跌(+/-)", "漲跌點數", "漲跌百分比(%)", "特殊處理註記"],
      data: [["發行量加權股價指數", "38,667.49", "<p style ='color:green'>-<\/p>", "853.20", "-2.16", ""]],
    },
  ],
}

const FMTQIK = {
  stat: "OK",
  date: "20261201",
  title: "115年12月市場成交資訊",
  fields: ["日期", "成交股數", "成交金額", "成交筆數", "發行量加權股價指數", "漲跌點數"],
  data: [["115/12/01", "12,604,360,605", "1,042,833,122,430", "4,524,685", "41,540.04", "420.49"]],
}

const REVENUE = [
  {
    出表日期: "1151217",
    資料年月: "11511",
    公司代號: "2330",
    公司名稱: "台積電",
    產業別: "半導體業",
    "營業收入-當月營收": "13955298",
    "營業收入-上月比較增減(%)": "-14.68",
    "營業收入-去年同月增減(%)": "6.35",
    "累計營業收入-當月累計營收": "143360999",
    "累計營業收入-前期比較增減(%)": "5.07",
    備註: "-",
  },
]

const ANNOUNCEMENTS = [
  {
    出表日期: "1151223",
    發言日期: "1151222",
    發言時間: "62014",
    公司代號: "2327",
    公司名稱: "國巨*",
    "主旨 ": "本公司網路資安事件說明",
    符合條款: "第26款",
    事實發生日: "1151220",
    說明: "1.事實發生日:115/12/20\n2.發生緣由:本公司偵測到資安事件",
  },
]

const MARGIN = [
  {
    股票代號: "00400A",
    股票名稱: "主動國泰動能高息",
    融資前日餘額: "13069",
    融資今日餘額: "12824",
    融資限額: "624660",
    融券前日餘額: "5",
    融券今日餘額: "5",
    融券限額: "624660",
    資券互抵: "",
  },
]

const NEWLISTING = [
  {
    Code: "7874",
    Company: "禾碩康-KY",
    ApplicationDate: "1150429",
    ApprovedListingDate: "1151222",
    ListingDate: "",
    Underwriter: "凱基",
    UnderwritingPrice: "96.13",
    "AmountofCapital ": "270000",
  },
]

const HOLIDAYS = [
  { Name: "中華民國開國紀念日", Date: "1160101", Weekday: "五", Description: "依規定放假1日。" },
  { Name: "國曆新年開始交易日", Date: "1160104", Weekday: "一", Description: "111年1月4日起開始交易。" },
]

const INDEX_HIST = [{ Date: "1151201", OpeningIndex: "41118.57", HighestIndex: "42291.20", LowestIndex: "41118.57", ClosingIndex: "41540.04" }]

function stubFetch() {
  globalThis.fetch = async (url) => {
    const u = String(url)
    const json = (v) => new Response(JSON.stringify(v), { status: 200 })
    if (u.includes("/opendata/t187ap03_L")) return json(COMPANIES)
    if (u.includes("/exchangeReport/STOCK_DAY_ALL")) return json(QUOTES)
    if (u.includes("/exchangeReport/STOCK_DAY_AVG?")) return json(STOCK_DAY_AVG)
    if (u.includes("/exchangeReport/STOCK_DAY?")) return json(STOCK_DAY)
    if (u.includes("/exchangeReport/BWIBBU_ALL")) return json(BWIBBU_ALL)
    if (u.includes("/exchangeReport/BWIBBU_d")) return json(BWIBBU_D)
    if (u.includes("/exchangeReport/MI_INDEX")) return json(MI_INDEX)
    if (u.includes("/exchangeReport/FMTQIK")) return json(FMTQIK)
    if (u.includes("/opendata/t187ap05_L")) return json(REVENUE)
    if (u.includes("/opendata/t187ap04_L")) return json(ANNOUNCEMENTS)
    if (u.includes("/exchangeReport/MI_MARGN")) return json(MARGIN)
    if (u.includes("/company/newlisting")) return json(NEWLISTING)
    if (u.includes("/holidaySchedule/holidaySchedule")) return json(HOLIDAYS)
    if (u.includes("/indicesReport/MI_5MINS_HIST")) return json(INDEX_HIST)
    return new Response("not found", { status: 404 })
  }
}

test("date and time helpers validate and convert ROC dates", () => {
  assert.equal(toYyyymmdd("2026-12-22"), "20261222")
  assert.equal(toYyyymmdd("20261222"), "20261222")
  assert.equal(toYyyymm("2026-12"), "202612")
  assert.equal(toYyyymm("202612"), "202612")
  assert.equal(rocToIso("1151222"), "2026-12-22")
  assert.equal(rocSlashToIso("115/12/01"), "2026-12-01")
  assert.equal(rocSlashToIso("月平均"), "月平均")
  assert.equal(formatTime("62014"), "06:20:14")
  assert.equal(formatTime("143005"), "14:30:05")
  assert.throws(() => toYyyymmdd("not-a-date"), /date must be YYYY-MM-DD or YYYYMMDD/)
  assert.throws(() => toYyyymmdd("22-12-2026"), /invalid date/)
  assert.throws(() => toYyyymmdd("2026-13-01"), /invalid date/)
  assert.throws(() => toYyyymm("2026-00"), /invalid month/)
})

test("company registry tools format and filter", async () => {
  stubFetch()
  const all = await listCompanies()
  assert.match(all, /^TWSE — listed companies \(2 matches, showing 2\)$/m)
  assert.match(all, /^- 2330 台積電 \(台灣積體電路製造股份有限公司\) — industry code 24, listed 1994-09-05$/m)
  const one = await listCompanies("台積")
  assert.match(one, /\(1 match for "台積", showing 1\)/)
  await assert.rejects(() => listCompanies("NOPE"), /No TWSE-listed company matches "NOPE"/)
  await assert.rejects(() => listCompanies(undefined, 500), /limit must be an integer from 1 to 200/)

  const profile = await companyProfile("2330")
  assert.match(profile, /^TWSE — company 2330 台積電$/m)
  assert.match(profile, /^- English name: TSMC$/m)
  assert.match(profile, /^- chairman: 魏哲家$/m)
  assert.match(profile, /^- listed: 1994-09-05$/m)
  assert.match(profile, /^- website: https:\/\/www\.tsmc\.com$/m)
  await assert.rejects(() => companyProfile("9999"), /No TWSE-listed company with code "9999"/)
  await assert.rejects(() => companyProfile("AB"), /code must be a TWSE stock code/)
})

test("quote, history and valuation tools format rows", async () => {
  stubFetch()
  const quotes = await dailyQuotes()
  assert.match(quotes, /^TWSE — daily quotes for 2026-12-22 \(1 match, showing 1\)$/m)
  assert.match(quotes, /^- 2330 台積電: close 2280\.00 \(change 0\.00\), open 2270\.00, high 2335\.00, low 2270\.00, volume 40249937, value 92405821913, trades 104751$/m)
  const filtered = await dailyQuotes("2330")
  assert.match(filtered, /\(1 match, showing 1\)/)
  await assert.rejects(() => dailyQuotes("ZZZZ"), /No TWSE daily quote matches "ZZZZ"/)

  const hist = await stockHistory("2330", "2026-12")
  assert.match(hist, /^TWSE — daily trading history for 2330 .* — 1 trading days$/m)
  assert.match(hist, /^- 2026-12-01: open 2,270\.00, high 2,335\.00, low 2,270\.00, close 2,280\.00, change 0\.00, volume 40,249,937/m)
  await assert.rejects(() => stockHistory("2330", "2026/12"), /month must be YYYY-MM or YYYYMM/)
  await assert.rejects(() => stockHistory("2330", "12-2026"), /invalid month/)
  await assert.rejects(() => stockHistory("2330", "2026-13"), /invalid month/)

  const avg = await stockMonthlyAverage("2330", "2026-12")
  assert.match(avg, /^- 2026-12-01: 2,280\.00$/m)
  assert.match(avg, /^- 2026-12-02: 2,310\.00$/m)

  const val = await valuation()
  assert.match(val, /^TWSE — valuation ratios for 2026-12-22 \(1 match, showing 1\)$/m)
  assert.match(val, /^- 2330 台積電: P\/E 24\.50, dividend yield 2\.10%, P\/B 7\.20$/m)

  const byDate = await valuationByDate("2026-12-22")
  assert.match(byDate, /^TWSE — valuation on 20261222 .* — 1 match, showing 1$/m)
  assert.match(byDate, /^- 2330 台積電: close 2,280\.00, dividend yield 2\.10%, P\/E 24\.50, P\/B 7\.20 \(dividend year 114, financials 115\/3\)$/m)
  await assert.rejects(() => valuationByDate("2026-12-22", "9999"), /No TWSE valuation row matches "9999" on 20261222/)
})

test("market, revenue, announcements, margin, listings, calendar and index tools", async () => {
  stubFetch()
  const indices = await marketIndices("2026-12-22")
  assert.match(indices, /^TWSE — market indices on 20261222 \(1 table\)$/m)
  assert.match(indices, /^## 115年12月22日 價格指數\(臺灣證券交易所\)$/m)
  assert.match(indices, /^指數 \| 收盤指數 \| 漲跌\(\+\/-\) \| 漲跌點數 \| 漲跌百分比\(%\) \| 特殊處理註記$/m)
  assert.match(indices, /^發行量加權股價指數 \| 38,667\.49 \| - \| 853\.20 \| -2\.16 \| $/m)

  const summary = await monthlyMarketSummary("2026-12")
  assert.match(summary, /^TWSE — monthly market summary \(115年12月市場成交資訊\) — 1 sessions$/m)
  assert.match(summary, /^- 2026-12-01: TAIEX 41,540\.04 \(420\.49\), volume 12,604,360,605, value 1,042,833,122,430, trades 4,524,685$/m)

  const rev = await monthlyRevenue("2330")
  assert.match(rev, /^TWSE — monthly revenue \(1 match, showing 1\)$/m)
  assert.match(rev, /^- 2330 台積電 \(2026-11\): revenue 13955298, MoM -14\.68%, YoY 6\.35%, YTD 143360999 \(5\.07%\)$/m)

  const ann = await materialAnnouncements("2327")
  assert.match(ann, /^TWSE — material announcements \(1 match, showing 1\)$/m)
  assert.match(ann, /^- 2327 國巨\* \(2026-12-22 06:20:14\): 本公司網路資安事件說明 — 1\.事實發生日:115\/12\/20 2\.發生緣由/m)

  const margin = await marginTrading("00400A")
  assert.match(margin, /^- 00400A 主動國泰動能高息: margin balance 12824 \(prev 13069, limit 624660\), short balance 5 \(prev 5, limit 624660\), offset 0$/m)

  const listings = await newListings("7874")
  assert.match(listings, /^- 7874 禾碩康-KY: application 2026-04-29, approved listing 2026-12-22, listing date not listed yet, underwriter 凱基, price 96\.13, capital 270000$/m)

  const cal = await holidaySchedule(2027)
  assert.match(cal, /^TWSE — market open\/close calendar \(2 entries\)$/m)
  assert.match(cal, /^- 2027-01-01 \(五\): 中華民國開國紀念日 — 依規定放假1日。$/m)
  await assert.rejects(() => holidaySchedule(2019), /year must be an integer from 2020 to 2100/)
  await assert.rejects(() => holidaySchedule(2030), /has no entries for 2030/)

  const idx = await indexHistory()
  assert.match(idx, /^TWSE — TAIEX daily index history for the current month \(1 days\)$/m)
  assert.match(idx, /^- 2026-12-01: open 41118\.57, high 42291\.20, low 41118\.57, close 41540\.04$/m)
})

test("HTTP and TWSE status errors are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listCompanies(), /TWSE responded HTTP 503/)
  globalThis.fetch = async () => new Response(JSON.stringify({ stat: "很抱歉，沒有符合條件的資料!" }), { status: 200 })
  await assert.rejects(() => stockHistory("2330", "2026-12"), /TWSE returned no trading data for 2330 in 2026-12/)
  globalThis.fetch = async () => new Response("<html>oops</html>", { status: 200 })
  await assert.rejects(() => indexHistory(), /TWSE returned invalid JSON/)
})

function listTools() {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist/index.js"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] })
    let buf = ""
    let tools = null
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error("server did not answer tools/list within 8s"))
    }, 8000)
    child.stdout.on("data", (chunk) => {
      buf += chunk.toString()
      let i
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (!line) continue
        let msg
        try {
          msg = JSON.parse(line)
        } catch {
          continue
        }
        if (msg.id === 2 && msg.result) tools = msg.result.tools
      }
      if (tools) {
        clearTimeout(timer)
        child.kill()
        resolve(tools)
      }
    })
    child.stderr.on("data", () => {})
    child.on("error", reject)
    const send = (o) => child.stdin.write(JSON.stringify(o) + "\n")
    send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } })
    setTimeout(() => send({ jsonrpc: "2.0", method: "notifications/initialized" }), 100)
    setTimeout(() => send({ jsonrpc: "2.0", id: 2, method: "tools/list" }), 200)
  })
}

test("server boots and registers its 15 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 15)
  const names = new Set(tools.map((t) => t.name))
  for (const required of [
    "list_companies",
    "company_profile",
    "daily_quotes",
    "stock_history",
    "stock_monthly_average",
    "valuation",
    "valuation_by_date",
    "market_indices",
    "monthly_market_summary",
    "monthly_revenue",
    "material_announcements",
    "margin_trading",
    "new_listings",
    "holiday_schedule",
    "index_history",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})
