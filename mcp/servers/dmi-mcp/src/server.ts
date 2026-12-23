import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { latestObservations, listParameters, listStations, observationHistory } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "dmi-mcp", version: "1.0.0" })

  server.tool(
    "list_parameters",
    "List all observation parameter IDs measured by DMI (Danish Meteorological Institute) stations, with the number of stations for each (for example temp_dry, humidity, wind_speed).",
    {},
    async () => {
      try {
        return text(await listParameters())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_stations",
    "List or search DMI weather stations in Denmark (and nearby): station ID, name, type, coordinates and measured parameters.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by station name or station ID, e.g. København or 06181"),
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
    "Latest DMI observations for one parameter over the last hours, one newest value per station. Optionally filter by station ID.",
    {
      parameter: z.string().min(2).max(60).describe("DMI parameter ID, e.g. temp_dry, humidity, wind_speed"),
      station_id: z.string().min(3).max(20).optional().describe("Optional DMI station ID, e.g. 06181"),
      hours: z.number().int().min(1).max(168).default(6).describe("Look-back window in hours (default 6)"),
      limit: z.number().int().min(1).max(200).default(20).describe("Maximum stations to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await latestObservations(a.parameter, a.station_id, a.hours, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "observation_history",
    "Observation time series for one DMI station and parameter between a start and end date/time (ISO dates, max 1000 records, latest 200 shown).",
    {
      parameter: z.string().min(2).max(60).describe("DMI parameter ID, e.g. temp_dry"),
      station_id: z.string().min(3).max(20).describe("DMI station ID, e.g. 06181"),
      start: z.string().min(8).max(30).describe("Start date or datetime, ISO format (e.g. 2026-12-22 or 2026-12-22T00:00:00Z)"),
      end: z.string().min(8).max(30).optional().describe("End date or datetime (default now)"),
    },
    async (a) => {
      try {
        return text(await observationHistory(a.parameter, a.station_id, a.start, a.end))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
