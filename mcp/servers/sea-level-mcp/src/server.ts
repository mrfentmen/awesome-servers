import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getStation, getTideGaugeData, listStations, nearbyStations } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const idSchema = z.number().int().min(1).max(100000).describe("PSMSL station id from list_stations or nearby_stations")

export function createServer(): McpServer {
  const server = new McpServer({ name: "sea-level-mcp", version: "1.0.0" })

  server.tool(
    "list_stations",
    "Search the PSMSL tide-gauge network (1,600+ stations): filter by station name and/or country.",
    {
      query: z.string().max(100).optional().describe("Text to match in the station name, e.g. Brest or Battery"),
      country: z.string().max(100).optional().describe("Country name or code, e.g. United States or GBR"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum stations to show (default 30)"),
    },
    async (a) => {
      try {
        return text(await listStations(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_station",
    "Get a PSMSL station summary: country, coordinates, record ranges, latest annual sea level, 10-year mean and change since the first year.",
    { id: idSchema },
    async (a) => {
      try {
        return text(await getStation(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_tide_gauge_data",
    "Get monthly or annual sea-level records (mm on the Revised Local Reference datum) for a PSMSL station, newest first.",
    {
      id: idSchema,
      kind: z.enum(["monthly", "annual"]).optional().describe("monthly or annual records (default annual)"),
      start_year: z.number().int().min(1700).max(2200).optional().describe("First year to include"),
      end_year: z.number().int().min(1700).max(2200).optional().describe("Last year to include"),
      limit: z.number().int().min(1).max(500).optional().describe("Maximum records to return (default 60)"),
    },
    async (a) => {
      try {
        return text(await getTideGaugeData(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "nearby_stations",
    "Find the PSMSL tide gauges nearest to a latitude/longitude point, with distance in km.",
    {
      lat: z.number().min(-90).max(90).describe("Latitude in degrees, -90 to 90"),
      lon: z.number().min(-180).max(180).describe("Longitude in degrees, -180 to 180"),
      limit: z.number().int().min(1).max(50).optional().describe("Number of stations to return (default 10)"),
    },
    async (a) => {
      try {
        return text(await nearbyStations(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
