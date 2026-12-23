import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { forecast, latestObservations, listStations } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "iceland-met-mcp", version: "1.0.0" })

  server.tool(
    "list_stations",
    "List or search active Icelandic Met Office weather stations: station ID, name, abbreviation, coordinates and elevation.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by station name, abbreviation or ID, e.g. Reykjavík or 1470"),
      limit: z.number().int().min(1).max(200).default(30).describe("Maximum stations to return (default 30)"),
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
    "Latest 10-minute AWS observations for one Icelandic station: temperature, max/min temperature, wind and gusts, humidity, dew point, pressure and precipitation.",
    {
      station_id: z.string().min(1).max(8).describe("Numeric station ID, e.g. 1470 for Reykjavík Háahlíð"),
      parameters: z.string().min(1).max(60).default("basic").describe("Parameter group or comma list, e.g. basic or t,f,rh (default basic)"),
    },
    async (a) => {
      try {
        return text(await latestObservations(a.station_id, a.parameters))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "forecast",
    "Icelandic Met Office weather forecast for one station: time, temperature, wind speed and direction, and weather text for the next steps.",
    {
      station_id: z.string().min(1).max(8).describe("Numeric station ID, e.g. 1470"),
      steps: z.number().int().min(1).max(60).default(24).describe("Number of forecast steps to return (default 24)"),
    },
    async (a) => {
      try {
        return text(await forecast(a.station_id, a.steps))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
