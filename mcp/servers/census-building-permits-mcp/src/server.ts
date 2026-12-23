import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { listDataTypes, residentialConstruction } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "census-building-permits-mcp", version: "1.0.0" })

  server.tool(
    "residential_construction",
    "US Census EITS New Residential Construction (resconst): building permits, housing starts and housing completions at the US level, with program_code / data_type_code / seasonally_adj filters and time_slot names. Requires a free CENSUS_API_KEY (https://api.census.gov/data/key_signup.html).",
    {
      time: z.string().min(4).max(24).describe('Period: year "2024", month/quarter "2024-01" or "2024-Q1", or a range start "from 2024-01"'),
      data_type_code: z.string().max(30).optional().describe('Optional item type filter, e.g. a code from list_data_types (case-insensitive)'),
      program_code: z.string().max(30).optional().describe("Optional component filter, e.g. a code from list_data_types"),
      seasonally_adj: z.enum(["yes", "no"]).optional().describe("Optional seasonally adjusted filter"),
      limit: z.number().int().min(1).max(1000).default(200).describe("Max rows to show (default 200)"),
    },
    async (a) => {
      try {
        return text(
          await residentialConstruction({
            time: a.time,
            dataTypeCode: a.data_type_code,
            programCode: a.program_code,
            seasonallyAdj: a.seasonally_adj,
            limit: a.limit,
          })
        )
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_data_types",
    "List the distinct program_code / data_type_code / seasonally_adj combinations published by US Census EITS New Residential Construction for a time period. Requires CENSUS_API_KEY.",
    {
      time: z.string().min(4).max(24).describe('Period: year "2024", month/quarter "2024-01" or "2024-Q1", or a range start "from 2024-01"'),
      limit: z.number().int().min(1).max(300).default(100).describe("Max code combinations to show (default 100)"),
    },
    async (a) => {
      try {
        return text(await listDataTypes(a.time, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
