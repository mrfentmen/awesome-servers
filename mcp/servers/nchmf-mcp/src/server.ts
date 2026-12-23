import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { currentWeather, dailyForecast, hourlyForecast } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const coords = {
  lat: z.number().min(-90).max(90).describe("Latitude in degrees"),
  lon: z.number().min(-180).max(180).describe("Longitude in degrees"),
}

export function createServer(): McpServer {
  const server = new McpServer({ name: "nchmf-mcp", version: "1.0.0" })

  server.tool(
    "current_weather",
    "Current weather from the nearest NCHMF Vietnam station for a latitude and longitude: temperature, conditions, humidity, rainfall and wind.",
    coords,
    async (a) => {
      try {
        return text(await currentWeather(a.lat, a.lon))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hourly_forecast",
    "NCHMF Vietnam hourly forecast (today's 01/07/13/19h steps) for the nearest station to a latitude and longitude: temperature, rain, chance of rain, humidity, wind and conditions.",
    coords,
    async (a) => {
      try {
        return text(await hourlyForecast(a.lat, a.lon))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_forecast",
    "NCHMF Vietnam daily forecast up to 10 days for the nearest station to a latitude and longitude: min/max temperature, rain, chance of rain, humidity, wind and conditions.",
    {
      ...coords,
      days: z.number().int().min(1).max(10).default(5).describe("Number of days to return (default 5)"),
    },
    async (a) => {
      try {
        return text(await dailyForecast(a.lat, a.lon, a.days))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
