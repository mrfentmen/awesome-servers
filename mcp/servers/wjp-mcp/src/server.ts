import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { countryScores, countryTrend, listIndicators, ranking } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "wjp-mcp", version: "1.0.0" })

  server.tool(
    "list_indicators",
    "List the WJP Rule of Law Index indicators: overall score and the 8 factors (constraints on government powers, absence of corruption, open government, fundamental rights, order and security, regulatory enforcement, civil justice, criminal justice).",
    {},
    async () => {
      try {
        return text(await listIndicators())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "country_scores",
    "WJP Rule of Law Index scores for one country: overall score and all 8 factor scores (0 to 1, higher is better) for the latest year or a specific year.",
    {
      country: z.string().min(2).max(60).describe("Country name or ISO3 code, e.g. New Zealand, Denmark or NZL"),
      year: z.number().int().min(2013).max(2025).optional().describe("Optional year (2013-2025; some years are missing)"),
    },
    async (a) => {
      try {
        return text(await countryScores(a.country, a.year))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "country_trend",
    "Time series for one WJP Rule of Law Index indicator in one country. Default indicator is the overall score (WJP_ROL_OVRL); factors are WJP_ROL_FAC_1 to WJP_ROL_FAC_8.",
    {
      country: z.string().min(2).max(60).describe("Country name or ISO3 code, e.g. New Zealand or NZL"),
      indicator: z.string().min(2).max(60).default("WJP_ROL_OVRL").describe("Indicator code or name, e.g. WJP_ROL_OVRL or WJP_ROL_FAC_2 (default overall score)"),
    },
    async (a) => {
      try {
        return text(await countryTrend(a.country, a.indicator))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "ranking",
    "Top countries by a WJP Rule of Law Index indicator for a given year.",
    {
      year: z.number().int().min(2013).max(2025).describe("Year (2013-2025; some years are missing)"),
      indicator: z.string().min(2).max(60).default("WJP_ROL_OVRL").describe("Indicator code or name (default WJP_ROL_OVRL)"),
      limit: z.number().int().min(1).max(50).default(10).describe("Number of top countries to return (default 10)"),
    },
    async (a) => {
      try {
        return text(await ranking(a.year, a.indicator, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
