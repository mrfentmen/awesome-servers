import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { latestObservations, listStations } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "saws-mcp", version: "1.0.0" })

  server.tool(
    "list_stations",
    "South African Weather Service station catalogue (WIS 2.0): name, WIGOS and WMO IDs, coordinates, facility type, territory and status.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by station name, WIGOS/WMO ID or territory, e.g. Cape Town or 68558"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum stations to return (default 50)"),
    },
    async (a) => {
      try {
        return text(await listStations(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "latest_observations",
    "Latest SAWS WIS 2.0 SYNOP observations (sorted newest first): report time, WIGOS station ID, phenomenon, value and units. Optional station filter over the newest records.",
    {
      station: z.string().min(1).max(40).optional().describe("WIGOS station identifier filter, e.g. 0-20000-0-68263"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum observation records to return (default 50)"),
    },
    async (a) => {
      try {
        return text(await latestObservations(a.station, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
