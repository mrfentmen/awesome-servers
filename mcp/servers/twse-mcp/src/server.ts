import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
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
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "twse-mcp", version: "1.0.0" })

  server.tool(
    "list_companies",
    "List TWSE-listed companies from the Taiwan Stock Exchange company registry: code, short name, full name, industry code and listing date. Optional keyword filter on code, name or industry. Keyless.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code, Chinese/English name or industry code, e.g. 2330, TSMC or 台積"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await listCompanies(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "company_profile",
    "Full TWSE registry profile for one listed company: Chinese and English names, chairman, president, spokesperson, phone, establishment and listing dates, capital, address, website, transfer agent and auditor.",
    { code: z.string().min(4).max(6).describe("TWSE stock code such as 2330 or 0050") },
    async (a) => {
      try {
        return text(await companyProfile(a.code))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_quotes",
    "Latest daily trading quotes for every TWSE-listed security: close, change, open, high, low, volume, value and number of trades. Optional filter by code or name.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code or name, e.g. 2330 or 台積電"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await dailyQuotes(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "stock_history",
    "Daily trading history for one TWSE security in a chosen month: open, high, low, close, change, volume, value and trades for each session.",
    {
      code: z.string().min(4).max(6).describe("TWSE stock code such as 2330"),
      month: z.string().min(6).max(7).describe("Month as YYYY-MM (for example 2026-12)"),
    },
    async (a) => {
      try {
        return text(await stockHistory(a.code, a.month))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "stock_monthly_average",
    "Daily closing prices and the monthly average closing price for one TWSE security in a chosen month.",
    {
      code: z.string().min(4).max(6).describe("TWSE stock code such as 2330"),
      month: z.string().min(6).max(7).describe("Month as YYYY-MM (for example 2026-12)"),
    },
    async (a) => {
      try {
        return text(await stockMonthlyAverage(a.code, a.month))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "valuation",
    "Latest P/E ratio, dividend yield and price-to-book ratio for every TWSE-listed stock. Optional filter by code or name.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code or name, e.g. 2330 or 台積電"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await valuation(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "valuation_by_date",
    "P/E ratio, dividend yield, price-to-book ratio, closing price, dividend year and financial period for TWSE-listed stocks on a chosen trading date.",
    {
      date: z.string().min(8).max(10).describe("Trading date as YYYY-MM-DD or YYYYMMDD, e.g. 2026-12-22"),
      query: z.string().min(1).max(60).optional().describe("Filter by stock code or name"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await valuationByDate(a.date, a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "market_indices",
    "TWSE market indices for a chosen trading date (price index table: index name, closing index, change and percent change).",
    { date: z.string().min(8).max(10).describe("Trading date as YYYY-MM-DD or YYYYMMDD, e.g. 2026-12-22") },
    async (a) => {
      try {
        return text(await marketIndices(a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "monthly_market_summary",
    "TWSE daily market totals for a chosen month: trade volume, trade value, number of trades, TAIEX closing index and change.",
    { month: z.string().min(6).max(7).describe("Month as YYYY-MM (for example 2026-12)") },
    async (a) => {
      try {
        return text(await monthlyMarketSummary(a.month))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "monthly_revenue",
    "Monthly revenue filings of TWSE-listed companies: current-month revenue, month-over-month and year-over-year change, and year-to-date revenue. Optional filter by code or name.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code or company name"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await monthlyRevenue(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "material_announcements",
    "Recent material announcements filed by TWSE-listed companies: code, company, filing time, subject and full explanation text. Optional filter by code, name or keyword.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code, company name or keyword"),
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum rows to return (default 20, max 100)"),
    },
    async (a) => {
      try {
        return text(await materialAnnouncements(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "margin_trading",
    "TWSE margin trading balances per stock: margin buys and balance, short sells and balance, limits and offsetting trades. Optional filter by code or name.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code or name"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await marginTrading(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "new_listings",
    "Recent applications and approvals for new TWSE listings: company, application date, committee and approval dates, listing date, underwriter and price.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by stock code or company name"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum rows to return (default 30, max 200)"),
    },
    async (a) => {
      try {
        return text(await newListings(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "holiday_schedule",
    "TWSE market open and close calendar: holidays and trading-day notes. Optional Gregorian year filter (for example 2027).",
    { year: z.number().int().min(2020).max(2100).optional().describe("Gregorian year filter, e.g. 2027") },
    async (a) => {
      try {
        return text(await holidaySchedule(a.year))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "index_history",
    "TAIEX daily index history for the current month: date, opening, highest, lowest and closing index.",
    {},
    async () => {
      try {
        return text(await indexHistory())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
