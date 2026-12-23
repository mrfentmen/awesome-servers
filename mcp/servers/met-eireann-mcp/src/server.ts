import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { currentObservations, pointForecast, stationHistory, threeDayForecast } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "met-eireann-mcp", version: "1.0.0" })

  server.tool(
    "current_observations",
    "Live Met Éireann weather station observations across Ireland: temperature, weather, wind, humidity, rainfall and pressure. Optional station filter (for example dublin, cork, athenry).",
    { station: z.string().min(1).max(60).optional().describe("Station name filter, e.g. Dublin or Athenry") },
    async (a) => {
      try {
        return text(await currentObservations(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "three_day_forecast",
    "Met Éireann 3-day station forecast for Ireland: daily min and max temperature, day and night weather, wind speed and direction. Optional station filter.",
    { station: z.string().min(1).max(60).optional().describe("Location filter, e.g. Dublin or Cork") },
    async (a) => {
      try {
        return text(await threeDayForecast(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "point_forecast",
    "Met Éireann hourly point forecast for any latitude and longitude in or near Ireland: temperature, wind, gusts, humidity, pressure, precipitation and weather symbol for the next hours.",
    {
      lat: z.number().min(-90).max(90).describe("Latitude in degrees"),
      lon: z.number().min(-180).max(180).describe("Longitude in degrees"),
      hours: z.number().int().min(1).max(48).default(12).describe("Number of forecast steps (default 12)"),
    },
    async (a) => {
      try {
        return text(await pointForecast(a.lat, a.lon, a.hours))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "station_history",
    "Met Éireann hourly reports for one Irish station today: temperature, weather, wind and gusts, humidity, rainfall and pressure.",
    {
      station: z.string().min(2).max(40).describe("Station slug such as dublin, cork, galway or athenry"),
      reports: z.number().int().min(1).max(48).default(12).describe("Number of latest reports (default 12)"),
    },
    async (a) => {
      try {
        return text(await stationHistory(a.station, a.reports))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
