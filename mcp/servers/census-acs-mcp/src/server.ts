import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getAcsData, listVariables, stateProfile } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "census-acs-mcp", version: "1.0.0" })

  server.tool(
    "list_variables",
    "Search US Census American Community Survey (ACS 5-year) variables by code, label or concept (e.g. B01001_001E, median household income). Keyless. Use the codes with get_acs_data.",
    {
      query: z.string().max(80).optional().describe("Text to match against variable code, label or concept, e.g. B19013 or population"),
      year: z.number().int().min(2009).max(2025).default(2023).describe("ACS 5-year vintage year (default 2023)"),
      limit: z.number().int().min(1).max(100).default(25).describe("Max variables to return (default 25)"),
    },
    async (a) => {
      try {
        return text(await listVariables(a.query, a.limit, a.year))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_acs_data",
    "Fetch US Census ACS 5-year data rows for variable codes and a geography clause. Requires a free CENSUS_API_KEY (https://api.census.gov/data/key_signup.html).",
    {
      variables: z.array(z.string().min(1).max(30)).min(1).max(50).describe('Variable codes, e.g. ["NAME","B01001_001E"] (max 50)'),
      for_clause: z.string().min(3).max(80).describe('Geography clause, e.g. "state:*", "state:06", "county:*", "us:*"'),
      in_clause: z.string().max(120).optional().describe('Optional parent geography, e.g. "state:06" (for county:* / place:*)'),
      year: z.number().int().min(2009).max(2025).default(2023).describe("ACS 5-year vintage year (default 2023)"),
      limit: z.number().int().min(1).max(500).default(100).describe("Max rows to show (default 100)"),
    },
    async (a) => {
      try {
        return text(
          await getAcsData({
            variables: a.variables,
            forClause: a.for_clause,
            inClause: a.in_clause,
            year: a.year,
            limit: a.limit,
          })
        )
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "state_profile",
    "Fetch a quick profile for one US state from ACS 5-year: total population, median household income, housing units, median home value and median age. Requires CENSUS_API_KEY.",
    {
      state_fips: z.string().regex(/^\d{2}$/, "two-digit state FIPS code").describe('Two-digit state FIPS code, e.g. "06" for California'),
      year: z.number().int().min(2009).max(2025).default(2023).describe("ACS 5-year vintage year (default 2023)"),
    },
    async (a) => {
      try {
        return text(await stateProfile(a.state_fips, a.year))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
