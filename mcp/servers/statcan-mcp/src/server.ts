import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getCubeMetadata, getSeriesData, searchCubes } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "statcan-mcp", version: "1.0.0" })

  server.tool(
    "search_cubes",
    "Search Statistics Canada data tables (cubes) by title, CANSIM ID or product id. Returns product id, CANSIM ID, title, years, release date and archived status.",
    {
      query: z.string().min(1).max(100).describe("Words to find in the table title or id, e.g. consumer price index"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum tables to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchCubes(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_cube_metadata",
    "Read Statistics Canada table metadata for a product id: title, CANSIM ID, period, frequency, release date, archive status and dimensions with members.",
    {
      product_id: z.number().int().min(1).max(99999999).describe("StatCan product id from search_cubes, e.g. 18100004"),
    },
    async (a) => {
      try {
        return text(await getCubeMetadata(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_series_data",
    "Fetch the latest data points for 1 to 10 Statistics Canada vectors (series ids). Returns period, value and release time for each point.",
    {
      vector_ids: z.array(z.number().int().min(1).max(999999999)).min(1).max(10).describe("StatCan vector ids, e.g. [41690973]"),
      latest_n: z.number().int().min(1).max(120).optional().describe("Number of latest periods per vector (default 12)"),
    },
    async (a) => {
      try {
        return text(await getSeriesData(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
