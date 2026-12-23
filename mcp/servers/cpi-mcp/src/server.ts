import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { countryScores, countryTrend, ranking } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "cpi-mcp", version: "1.0.0" })

  server.tool(
    "country_scores",
    "Corruption Perceptions Index score (0-100, higher is cleaner) for one country: latest year by default, or a specific year. Includes region and country code.",
    {
      country: z.string().min(2).max(60).describe("Country name or ISO3 code, e.g. New Zealand, Denmark or NZL"),
      year: z.number().int().min(2012).max(2024).optional().describe("Optional year (2012-2024)"),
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
    "Corruption Perceptions Index time series for one country: score for every available year.",
    { country: z.string().min(2).max(60).describe("Country name or ISO3 code, e.g. New Zealand or NZL") },
    async (a) => {
      try {
        return text(await countryTrend(a.country))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "ranking",
    "Top countries by Corruption Perceptions Index score for a given year.",
    {
      year: z.number().int().min(2012).max(2024).describe("Year (2012-2024)"),
      limit: z.number().int().min(1).max(50).default(10).describe("Number of top countries to return (default 10)"),
    },
    async (a) => {
      try {
        return text(await ranking(a.year, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
