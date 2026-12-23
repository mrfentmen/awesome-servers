import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { currentObservations, riverForecast } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "rhmz-mcp", version: "1.0.0" })

  server.tool(
    "current_observations",
    "Live RHMZ Serbia meteorological station observations: temperature, pressure, wind direction and speed, humidity and weather description. Optional station name filter.",
    { station: z.string().min(1).max(60).optional().describe("Station name filter, e.g. Palić or Beograd") },
    async (a) => {
      try {
        return text(await currentObservations(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "river_forecast",
    "RHMZ Serbia river level forecast: current water level, daily forecast levels and defence thresholds per hydrological station. Optional river and station filters.",
    {
      river: z.string().min(1).max(60).optional().describe("River name filter, e.g. DUNAV or SAVA"),
      station: z.string().min(1).max(60).optional().describe("Hydrological station filter, e.g. BEZDAN or APATIN"),
    },
    async (a) => {
      try {
        return text(await riverForecast(a.river, a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
