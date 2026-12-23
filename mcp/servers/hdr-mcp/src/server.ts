import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { countryProfile, indicatorTrend, listIndicators, ranking } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "hdr-mcp", version: "1.0.0" })

  server.tool(
    "list_indicators",
    "List all indicator prefixes in the UN Human Development Report composite indices CSV (hdi, le, eys, mys, gnipc, gii, ihdi, phdi, ...), with labels and available year ranges.",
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
    "country_profile",
    "Human Development Report profile for one country and year: HDI group, region, HDI rank (2022), HDI, life expectancy, expected and mean years of schooling, and GNI per capita.",
    {
      country: z.string().min(2).max(60).describe("Country name or ISO3 code, e.g. Norway, Kenya or NOR"),
      year: z.number().int().min(1990).max(2022).default(2022).describe("Year (1990-2022, default 2022)"),
    },
    async (a) => {
      try {
        return text(await countryProfile(a.country, a.year))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "indicator_trend",
    "Time series of one HDR indicator for one country across all available years. Default indicator is hdi; use list_indicators to see prefixes such as le, eys, mys, gnipc, gii, ihdi.",
    {
      country: z.string().min(2).max(60).describe("Country name or ISO3 code, e.g. Kenya or KEN"),
      indicator: z.string().min(2).max(30).default("hdi").describe("Indicator prefix, e.g. hdi, le, eys, mys, gnipc (default hdi)"),
    },
    async (a) => {
      try {
        return text(await indicatorTrend(a.country, a.indicator))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "ranking",
    "Top countries on one HDR indicator for a given year (highest first; rank indicators list lowest rank number first).",
    {
      year: z.number().int().min(1990).max(2022).describe("Year (1990-2022)"),
      indicator: z.string().min(2).max(30).default("hdi").describe("Indicator prefix, e.g. hdi, le, gnipc (default hdi)"),
      limit: z.number().int().min(1).max(50).default(10).describe("Number of countries to return (default 10)"),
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
