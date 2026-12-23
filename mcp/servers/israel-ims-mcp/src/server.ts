import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { forecast, latestObservations, listCities } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "israel-ims-mcp", version: "1.0.0" })

  server.tool(
    "latest_observations",
    "Real-time Israel Meteorological Service station observations: temperature, humidity, rain, wind direction and speed, and wind gust. Optional station name or number filter.",
    { station: z.string().min(1).max(60).optional().describe("Station name or number filter, e.g. Jerusalem or 2") },
    async (a) => {
      try {
        return text(await latestObservations(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_cities",
    "List IMS forecast locations (cities and towns) with location ID, coordinates and height. Optional name filter.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by location name or ID, e.g. Jerusalem"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum locations to return (default 50)"),
    },
    async (a) => {
      try {
        return text(await listCities(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "forecast",
    "IMS 6-hourly city forecast (up to 7 days): temperature, min/max, humidity, wind, rain and feels-like. Filters locations by name or ID.",
    {
      city: z.string().min(1).max(60).describe("City or town name (or ID), e.g. Jerusalem or Tel Aviv"),
      steps: z.number().int().min(1).max(28).default(8).describe("Forecast steps to show per location, 6 hours each (default 8 = 2 days)"),
    },
    async (a) => {
      try {
        return text(await forecast(a.city, a.steps))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
