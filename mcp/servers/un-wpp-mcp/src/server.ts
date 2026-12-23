import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { listIndicators, listLocations, populationData } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "un-wpp-mcp", version: "1.0.0" })

  server.tool(
    "list_indicators",
    "List or search UN World Population Prospects Data Portal indicators (id, name, short code, description). Keyless. Use the id with population_data.",
    {
      query: z.string().max(80).optional().describe("Optional text to match against indicator name, short code, description or exact id"),
      limit: z.number().int().min(1).max(100).default(25).describe("Max indicators to return (default 25)"),
    },
    async (a) => {
      try {
        return text(await listIndicators(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_locations",
    "List or search UN World Population Prospects Data Portal locations (countries, regions, aggregates) with their numeric id and ISO codes. Keyless. Use the id with population_data.",
    {
      query: z.string().max(80).optional().describe("Optional text to match against location name, ISO2/ISO3 code or exact id"),
      limit: z.number().int().min(1).max(300).default(50).describe("Max locations to return (default 50)"),
    },
    async (a) => {
      try {
        return text(await listLocations(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "population_data",
    "Fetch UN World Population Prospects observations for indicator ids, location ids and a year range. Requires a free UN Data Portal Bearer token in the UN_POPULATION_TOKEN environment variable (https://population.un.org/dataportalapi). Optional dimension filters: variant/sex/category.",
    {
      indicators: z.string().min(1).max(200).describe("Comma-separated indicator ids from list_indicators, e.g. 49 or 49,47"),
      locations: z.string().min(1).max(200).describe("Comma-separated location ids from list_locations, e.g. 4 or 4,840 (900 = World)"),
      start_year: z.number().int().min(1950).max(2100).describe("First year (inclusive), e.g. 2020"),
      end_year: z.number().int().min(1950).max(2100).describe("Last year (inclusive), e.g. 2024"),
      variant: z.string().max(120).optional().describe("Optional variant filter, e.g. Medium, High, Low, Constant (name or id)"),
      sex: z.string().max(120).optional().describe("Optional sex filter, e.g. Both sexes, Male, Female (name or id)"),
      category: z.string().max(120).optional().describe("Optional category filter (name or id), if the indicator has categories"),
      page: z.number().int().min(1).max(100000).default(1).describe("Page number (default 1)"),
      page_size: z.number().int().min(1).max(1000).default(50).describe("Rows per page (default 50, max 1000)"),
    },
    async (a) => {
      try {
        return text(
          await populationData({
            indicators: a.indicators.trim(),
            locations: a.locations.trim(),
            startYear: a.start_year,
            endYear: a.end_year,
            variant: a.variant,
            sex: a.sex,
            category: a.category,
            page: a.page,
            pageSize: a.page_size,
          })
        )
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
