import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { listDevices, listMeasurements, recentMeasurements } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "safecast-mcp", version: "1.0.0" })

  server.tool(
    "list_measurements",
    "List Safecast radiation measurements filtered by capture date window and device id. Returns value, unit, coordinates, time and device.",
    {
      since: z.string().max(40).optional().describe("Earliest capture time, ISO date YYYY-MM-DD or datetime"),
      until: z.string().max(40).optional().describe("Latest capture time, ISO date YYYY-MM-DD or datetime"),
      device_id: z.number().int().min(1).optional().describe("Safecast device id"),
      per_page: z.number().int().min(1).max(100).optional().describe("Readings per page (default 20)"),
      page: z.number().int().min(1).optional().describe("Page number (default 1)"),
    },
    async (a) => {
      try {
        return text(await listMeasurements(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "recent_measurements",
    "Get recent Safecast radiation readings from the last N hours. Optionally filter by unit (cpm, usv, celcius). Newest readings come from the live feed.",
    {
      hours: z.number().min(1).max(720).optional().describe("Look-back window in hours (default 24)"),
      unit: z.string().max(20).optional().describe("Unit filter, e.g. cpm or usv"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum readings to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await recentMeasurements(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_devices",
    "List Safecast radiation monitoring devices: id, manufacturer, model and sensor.",
    {},
    async () => {
      try {
        return text(await listDevices())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
