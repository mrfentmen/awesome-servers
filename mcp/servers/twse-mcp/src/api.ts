/**
 * TWSE — Taiwan Stock Exchange (listed securities, prices, valuation, revenue, announcements).
 * Keyless: no signup, no API key, no environment variables.
 *
 * Sources:
 *  - OpenAPI: https://openapi.twse.com.tw/v1/... (swagger.json lists 143 endpoints)
 *  - Exchange reports: https://www.twse.com.tw/exchangeReport/...?response=json
 *
 * Dates in TWSE payloads use the ROC calendar (1151222 = 2026-12-22); this
 * server accepts Gregorian dates (YYYY-MM-DD or YYYYMMDD) and prints Gregorian
 * dates back where the format is unambiguous.
 */
const UA = "awesome-servers-mcp/1.0 (twse-mcp)"
const OPENAPI = "https://openapi.twse.com.tw/v1"
const REPORT = "https://www.twse.com.tw/exchangeReport"
const MAX_TEXT = 18000

export class TwseError extends Error {}

async function fetchJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    throw new TwseError(`TWSE request failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!res.ok) throw new TwseError(`TWSE responded HTTP ${res.status}`)
  const body = await res.text()
  try {
    return JSON.parse(body)
  } catch {
    throw new TwseError("TWSE returned invalid JSON")
  }
}

async function fetchList(url: string, what: string): Promise<Record<string, unknown>[]> {
  const payload = await fetchJson(url)
  if (!Array.isArray(payload)) throw new TwseError(`TWSE returned an unexpected response for ${what}`)
  return payload as Record<string, unknown>[]
}

function str(v: unknown): string {
  if (typeof v === "number") return String(v)
  return typeof v === "string" ? v.trim() : ""
}

/** Some TWSE keys carry a trailing space (for example "主旨 " and "AmountofCapital "). */
function get(o: Record<string, unknown>, key: string): string {
  if (key in o) return str(o[key])
  for (const k of Object.keys(o)) {
    if (k.trim() === key) return str(o[k])
  }
  return ""
}

function cleanCell(v: unknown): string {
  return str(v).replace(/<[^>]*>/g, "").trim()
}

function limitText(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated)` : s
}

function checkLimit(limit: number, max: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > max) {
    throw new TwseError(`limit must be an integer from 1 to ${max}`)
  }
}

export function toYyyymmdd(input: string): string {
  const s = input.trim().replace(/-/g, "")
  if (!/^\d{8}$/.test(s)) throw new TwseError("date must be YYYY-MM-DD or YYYYMMDD")
  const y = Number(s.slice(0, 4))
  const m = Number(s.slice(4, 6))
  const d = Number(s.slice(6, 8))
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) throw new TwseError(`invalid date "${input}"`)
  return s
}

export function toYyyymm(input: string): string {
  const s = input.trim().replace(/-/g, "")
  if (!/^\d{6}$/.test(s)) throw new TwseError("month must be YYYY-MM or YYYYMM")
  const y = Number(s.slice(0, 4))
  const m = Number(s.slice(4, 6))
  if (y < 1990 || y > 2100 || m < 1 || m > 12) throw new TwseError(`invalid month "${input}"`)
  return s
}

function checkCode(code: string): string {
  const c = code.trim().toUpperCase()
  if (!/^[0-9A-Z]{4,6}$/.test(c)) throw new TwseError("code must be a TWSE stock code such as 2330 or 0050")
  return c
}

/** ROC compact date "1151222" -> "2026-12-22"; returns the input when it does not match. */
export function rocToIso(roc: string): string {
  const s = roc.trim()
  if (!/^\d{7}$/.test(s)) return s
  return `${Number(s.slice(0, 3)) + 1911}-${s.slice(3, 5)}-${s.slice(5, 7)}`
}

/** Company registry dates mix Gregorian compact ("19620209") and ROC ("1151222") forms. */
export function compactDate(d: string): string {
  const s = d.trim()
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
  return rocToIso(s)
}

/** ROC slash date "115/12/01" -> "2026-12-01"; returns the input when it does not match. */
export function rocSlashToIso(roc: string): string {
  const s = roc.trim()
  const m = s.match(/^(\d{2,3})\/(\d{2})\/(\d{2})$/)
  if (!m) return s
  return `${Number(m[1]) + 1911}-${m[2]}-${m[3]}`
}

export async function listCompanies(query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const rows = await fetchList(`${OPENAPI}/opendata/t187ap03_L`, "listed companies")
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) =>
        ["公司代號", "公司簡稱", "公司名稱", "英文簡稱", "產業別"].some((k) => get(r, k).toLowerCase().includes(q))
      )
    : rows
  if (list.length === 0) throw new TwseError(`No TWSE-listed company matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const code = get(r, "公司代號")
    const short = get(r, "公司簡稱")
    const name = get(r, "公司名稱")
    const extra: string[] = []
    if (get(r, "產業別")) extra.push(`industry code ${get(r, "產業別")}`)
    if (get(r, "上市日期")) extra.push(`listed ${compactDate(get(r, "上市日期"))}`)
    const full = name && name !== short ? ` (${name})` : ""
    return `- ${code} ${short}${full}${extra.length ? ` — ${extra.join(", ")}` : ""}`
  })
  const head = `TWSE — listed companies (${list.length} match${list.length === 1 ? "" : "es"}${q ? ` for "${query}"` : ""}, showing ${picked.length})`
  return limitText(`${head}\n${lines.join("\n")}`)
}

export async function companyProfile(code: string): Promise<string> {
  const c = checkCode(code)
  const rows = await fetchList(`${OPENAPI}/opendata/t187ap03_L`, "listed companies")
  const r = rows.find((x) => get(x, "公司代號").toUpperCase() === c)
  if (!r) throw new TwseError(`No TWSE-listed company with code "${code}"`)
  const fields: [string, string][] = [
    ["company name", get(r, "公司名稱")],
    ["short name", get(r, "公司簡稱")],
    ["English name", get(r, "英文簡稱")],
    ["industry code", get(r, "產業別")],
    ["chairman", get(r, "董事長")],
    ["president", get(r, "總經理")],
    ["spokesperson", [get(r, "發言人"), get(r, "發言人職稱")].filter(Boolean).join(", ")],
    ["phone", get(r, "總機電話")],
    ["established", compactDate(get(r, "成立日期"))],
    ["listed", compactDate(get(r, "上市日期"))],
    ["paid-in capital", get(r, "實收資本額")],
    ["shares issued", get(r, "已發行普通股數或TDR原股發行股數")],
    ["address", get(r, "住址")],
    ["website", get(r, "網址")],
    ["email", get(r, "電子郵件信箱")],
    ["transfer agent", get(r, "股票過戶機構")],
    ["auditor", get(r, "簽證會計師事務所")],
  ]
  const lines = fields.filter(([, v]) => v && v !== "－").map(([k, v]) => `- ${k}: ${v}`)
  return limitText(`TWSE — company ${c} ${get(r, "公司簡稱")}\n${lines.join("\n")}`)
}

export async function dailyQuotes(query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const rows = await fetchList(`${OPENAPI}/exchangeReport/STOCK_DAY_ALL`, "daily quotes")
  if (rows.length === 0) throw new TwseError("TWSE returned no daily quotes")
  const q = (query ?? "").trim().toLowerCase()
  const list = q ? rows.filter((r) => get(r, "Code").toLowerCase().includes(q) || get(r, "Name").toLowerCase().includes(q)) : rows
  if (list.length === 0) throw new TwseError(`No TWSE daily quote matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const close = get(r, "ClosingPrice")
    const change = get(r, "Change")
    return (
      `- ${get(r, "Code")} ${get(r, "Name")}: close ${close || "n/a"} (change ${change || "n/a"}), ` +
      `open ${get(r, "OpeningPrice") || "n/a"}, high ${get(r, "HighestPrice") || "n/a"}, low ${get(r, "LowestPrice") || "n/a"}, ` +
      `volume ${get(r, "TradeVolume") || "n/a"}, value ${get(r, "TradeValue") || "n/a"}, trades ${get(r, "Transaction") || "n/a"}`
    )
  })
  const date = rocToIso(get(rows[0], "Date"))
  return limitText(
    `TWSE — daily quotes for ${date || "latest session"} (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function stockHistory(code: string, month: string): Promise<string> {
  const c = checkCode(code)
  const m = toYyyymm(month)
  const data = (await fetchJson(`${REPORT}/STOCK_DAY?response=json&stockNo=${encodeURIComponent(c)}&date=${m}01`)) as Record<string, unknown>
  if (str(data.stat) !== "OK") {
    throw new TwseError(`TWSE returned no trading data for ${c} in ${month}: ${str(data.stat) || "empty response"}`)
  }
  const rows = Array.isArray(data.data) ? (data.data as unknown[][]) : []
  if (rows.length === 0) throw new TwseError(`TWSE returned no trading data for ${c} in ${month}`)
  const lines = rows.map(
    (r) =>
      `- ${rocSlashToIso(str(r[0]))}: open ${str(r[3])}, high ${str(r[4])}, low ${str(r[5])}, close ${str(r[6])}, ` +
      `change ${str(r[7])}, volume ${str(r[1])}, value ${str(r[2])}, trades ${str(r[8])}`
  )
  const title = str(data.title).replace(/\s+/g, " ")
  return limitText(`TWSE — daily trading history for ${c} (${title || month}) — ${rows.length} trading days\n${lines.join("\n")}`)
}

export async function stockMonthlyAverage(code: string, month: string): Promise<string> {
  const c = checkCode(code)
  const m = toYyyymm(month)
  const data = (await fetchJson(`${REPORT}/STOCK_DAY_AVG?response=json&stockNo=${encodeURIComponent(c)}&date=${m}01`)) as Record<string, unknown>
  if (str(data.stat) !== "OK") {
    throw new TwseError(`TWSE returned no closing prices for ${c} in ${month}: ${str(data.stat) || "empty response"}`)
  }
  const rows = Array.isArray(data.data) ? (data.data as unknown[][]) : []
  if (rows.length === 0) throw new TwseError(`TWSE returned no closing prices for ${c} in ${month}`)
  const lines = rows.map((r) => `- ${rocSlashToIso(str(r[0]))}: ${str(r[1])}`)
  const title = str(data.title).replace(/\s+/g, " ")
  return limitText(`TWSE — closing prices for ${c} (${title || month})\n${lines.join("\n")}`)
}

export async function valuation(query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const rows = await fetchList(`${OPENAPI}/exchangeReport/BWIBBU_ALL`, "valuation ratios")
  if (rows.length === 0) throw new TwseError("TWSE returned no valuation rows")
  const q = (query ?? "").trim().toLowerCase()
  const list = q ? rows.filter((r) => get(r, "Code").toLowerCase().includes(q) || get(r, "Name").toLowerCase().includes(q)) : rows
  if (list.length === 0) throw new TwseError(`No TWSE valuation row matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map(
    (r) =>
      `- ${get(r, "Code")} ${get(r, "Name")}: P/E ${get(r, "PEratio") || "n/a"}, ` +
      `dividend yield ${get(r, "DividendYield") || "n/a"}%, P/B ${get(r, "PBratio") || "n/a"}`
  )
  const date = rocToIso(get(rows[0], "Date"))
  return limitText(
    `TWSE — valuation ratios for ${date || "latest session"} (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function valuationByDate(date: string, query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const d = toYyyymmdd(date)
  const data = (await fetchJson(`${REPORT}/BWIBBU_d?response=json&date=${d}&selectType=ALL`)) as Record<string, unknown>
  if (str(data.stat) !== "OK") {
    throw new TwseError(`TWSE returned no valuation data for ${d}: ${str(data.stat) || "empty response"}`)
  }
  const rows = Array.isArray(data.data) ? (data.data as unknown[][]) : []
  const q = (query ?? "").trim().toLowerCase()
  const matched = q
    ? rows.filter((r) => str(r[0]).toLowerCase().includes(q) || str(r[1]).toLowerCase().includes(q))
    : rows
  if (matched.length === 0) throw new TwseError(`No TWSE valuation row matches "${query}" on ${d}`)
  const picked = matched.slice(0, limit)
  const lines = picked.map(
    (r) =>
      `- ${str(r[0])} ${str(r[1])}: close ${str(r[2])}, dividend yield ${str(r[3])}%, P/E ${str(r[5]) || "n/a"}, ` +
      `P/B ${str(r[6]) || "n/a"} (dividend year ${str(r[4])}, financials ${str(r[7])})`
  )
  const title = str(data.title).replace(/\s+/g, " ")
  return limitText(
    `TWSE — valuation on ${d} (${title}) — ${matched.length} match${matched.length === 1 ? "" : "es"}, showing ${picked.length}\n${lines.join("\n")}`
  )
}

export async function marketIndices(date: string): Promise<string> {
  const d = toYyyymmdd(date)
  const data = (await fetchJson(`${REPORT}/MI_INDEX?response=json&date=${d}&type=IND`)) as Record<string, unknown>
  if (data.stat !== undefined && str(data.stat) !== "OK") {
    throw new TwseError(`TWSE returned no market indices for ${d}: ${str(data.stat) || "empty response"}`)
  }
  const tables = Array.isArray(data.tables) ? (data.tables as Record<string, unknown>[]) : []
  if (tables.length === 0) throw new TwseError(`TWSE returned no market indices for ${d}`)
  const parts: string[] = [`TWSE — market indices on ${d} (${tables.length} table${tables.length === 1 ? "" : "s"})`]
  for (const t of tables) {
    parts.push(`## ${str(t.title).replace(/<[^>]*>/g, "").trim() || "table"}`)
    const fields = Array.isArray(t.fields) ? (t.fields as unknown[]).map(cleanCell) : []
    if (fields.length) parts.push(fields.join(" | "))
    const rows = Array.isArray(t.data) ? (t.data as unknown[][]) : []
    for (const r of rows.slice(0, 40)) parts.push(r.map(cleanCell).join(" | "))
    if (rows.length > 40) parts.push(`… (${rows.length - 40} more rows)`)
  }
  return limitText(parts.join("\n"))
}

export async function monthlyMarketSummary(month: string): Promise<string> {
  const m = toYyyymm(month)
  const data = (await fetchJson(`${REPORT}/FMTQIK?response=json&date=${m}01`)) as Record<string, unknown>
  if (str(data.stat) !== "OK") {
    throw new TwseError(`TWSE returned no market summary for ${month}: ${str(data.stat) || "empty response"}`)
  }
  const rows = Array.isArray(data.data) ? (data.data as unknown[][]) : []
  if (rows.length === 0) throw new TwseError(`TWSE returned no market summary for ${month}`)
  const lines = rows.map(
    (r) => `- ${rocSlashToIso(str(r[0]))}: TAIEX ${str(r[4])} (${str(r[5])}), volume ${str(r[1])}, value ${str(r[2])}, trades ${str(r[3])}`
  )
  const title = str(data.title).replace(/\s+/g, " ")
  return limitText(`TWSE — monthly market summary (${title || month}) — ${rows.length} sessions\n${lines.join("\n")}`)
}

export async function monthlyRevenue(query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const rows = await fetchList(`${OPENAPI}/opendata/t187ap05_L`, "monthly revenue")
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) => get(r, "公司代號").toLowerCase().includes(q) || get(r, "公司名稱").toLowerCase().includes(q))
    : rows
  if (list.length === 0) throw new TwseError(`No TWSE monthly revenue row matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const period = rocToIso(`${get(r, "資料年月")}01`).slice(0, 7) || get(r, "資料年月")
    return (
      `- ${get(r, "公司代號")} ${get(r, "公司名稱")} (${period}): revenue ${get(r, "營業收入-當月營收") || "n/a"}, ` +
      `MoM ${get(r, "營業收入-上月比較增減(%)") || "n/a"}%, YoY ${get(r, "營業收入-去年同月增減(%)") || "n/a"}%, ` +
      `YTD ${get(r, "累計營業收入-當月累計營收") || "n/a"} (${get(r, "累計營業收入-前期比較增減(%)") || "n/a"}%)`
    )
  })
  return limitText(
    `TWSE — monthly revenue (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export function formatTime(raw: string): string {
  const s = raw.trim()
  if (!/^\d{1,6}$/.test(s)) return s
  const p = s.padStart(6, "0")
  return `${p.slice(0, 2)}:${p.slice(2, 4)}:${p.slice(4, 6)}`
}

export async function materialAnnouncements(query?: string, limit = 20): Promise<string> {
  checkLimit(limit, 100)
  const rows = await fetchList(`${OPENAPI}/opendata/t187ap04_L`, "material announcements")
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) =>
        ["公司代號", "公司名稱", "主旨", "說明"].some((k) => get(r, k).toLowerCase().includes(q))
      )
    : rows
  if (list.length === 0) throw new TwseError(`No TWSE announcement matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const desc = get(r, "說明").replace(/\s+/g, " ")
    const short = desc.length > 240 ? `${desc.slice(0, 240)}…` : desc
    const when = `${rocToIso(get(r, "發言日期"))} ${formatTime(get(r, "發言時間"))}`.trim()
    return `- ${get(r, "公司代號")} ${get(r, "公司名稱")} (${when}): ${get(r, "主旨") || "n/a"}${short ? ` — ${short}` : ""}`
  })
  return limitText(
    `TWSE — material announcements (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function marginTrading(query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const rows = await fetchList(`${OPENAPI}/exchangeReport/MI_MARGN`, "margin trading")
  if (rows.length === 0) throw new TwseError("TWSE returned no margin trading rows")
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) => get(r, "股票代號").toLowerCase().includes(q) || get(r, "股票名稱").toLowerCase().includes(q))
    : rows
  if (list.length === 0) throw new TwseError(`No TWSE margin trading row matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map(
    (r) =>
      `- ${get(r, "股票代號")} ${get(r, "股票名稱")}: margin balance ${get(r, "融資今日餘額") || "0"} (prev ${get(r, "融資前日餘額") || "0"}, limit ${get(r, "融資限額") || "n/a"}), ` +
      `short balance ${get(r, "融券今日餘額") || "0"} (prev ${get(r, "融券前日餘額") || "0"}, limit ${get(r, "融券限額") || "n/a"}), offset ${get(r, "資券互抵") || "0"}`
  )
  return limitText(
    `TWSE — margin trading (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function newListings(query?: string, limit = 30): Promise<string> {
  checkLimit(limit, 200)
  const rows = await fetchList(`${OPENAPI}/company/newlisting`, "new listings")
  const q = (query ?? "").trim().toLowerCase()
  const list = q
    ? rows.filter((r) => get(r, "Code").toLowerCase().includes(q) || get(r, "Company").toLowerCase().includes(q))
    : rows
  if (list.length === 0) throw new TwseError(`No TWSE new listing matches "${query}"`)
  const picked = list.slice(0, limit)
  const lines = picked.map((r) => {
    const listed = rocToIso(get(r, "ListingDate"))
    const approved = rocToIso(get(r, "ApprovedListingDate"))
    return (
      `- ${get(r, "Code")} ${get(r, "Company")}: application ${rocToIso(get(r, "ApplicationDate")) || "n/a"}, ` +
      `approved listing ${approved || "n/a"}, listing date ${listed || "not listed yet"}, ` +
      `underwriter ${get(r, "Underwriter") || "n/a"}, price ${get(r, "UnderwritingPrice") || "n/a"}, capital ${get(r, "AmountofCapital") || "n/a"}`
    )
  })
  return limitText(
    `TWSE — recent new listings (${list.length} match${list.length === 1 ? "" : "es"}, showing ${picked.length})\n${lines.join("\n")}`
  )
}

export async function holidaySchedule(year?: number): Promise<string> {
  if (year !== undefined && (!Number.isInteger(year) || year < 2020 || year > 2100)) {
    throw new TwseError("year must be an integer from 2020 to 2100")
  }
  const rows = await fetchList(`${OPENAPI}/holidaySchedule/holidaySchedule`, "holiday schedule")
  const prefix = year !== undefined ? String(year - 1911).padStart(3, "0") : ""
  const list = prefix ? rows.filter((r) => get(r, "Date").startsWith(prefix)) : rows
  if (list.length === 0) throw new TwseError(`TWSE holiday schedule has no entries for ${year}`)
  const lines = list.map(
    (r) =>
      `- ${rocToIso(get(r, "Date"))} (${get(r, "Weekday") || "?"}): ${get(r, "Name") || "n/a"}${get(r, "Description") ? ` — ${get(r, "Description")}` : ""}`
  )
  return limitText(`TWSE — market open/close calendar (${list.length} entr${list.length === 1 ? "y" : "ies"})\n${lines.join("\n")}`)
}

export async function indexHistory(): Promise<string> {
  const rows = await fetchList(`${OPENAPI}/indicesReport/MI_5MINS_HIST`, "index history")
  if (rows.length === 0) throw new TwseError("TWSE returned no index history")
  const lines = rows.map(
    (r) =>
      `- ${rocToIso(get(r, "Date"))}: open ${get(r, "OpeningIndex")}, high ${get(r, "HighestIndex")}, ` +
      `low ${get(r, "LowestIndex")}, close ${get(r, "ClosingIndex")}`
  )
  return limitText(`TWSE — TAIEX daily index history for the current month (${rows.length} days)\n${lines.join("\n")}`)
}
