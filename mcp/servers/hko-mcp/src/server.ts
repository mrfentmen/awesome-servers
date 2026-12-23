import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  activeWarnings,
  currentWeather,
  dailyClimate,
  localForecast,
  nineDayForecast,
  specialWeatherTips,
  warningDetails,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "hko-mcp", version: "1.0.0" })

  server.tool(
    "local_forecast",
    "Hong Kong Observatory local weather forecast: general situation, forecast period, forecast description, outlook, fire danger warning and tropical cyclone information. Keyless.",
    {},
    async () => {
      try {
        return text(await localForecast())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "nine_day_forecast",
    "Hong Kong Observatory 9-day weather forecast: each day's date, weekday, weather, min/max temperature and humidity, wind, probability of significant rain, plus sea and soil temperature.",
    {},
    async () => {
      try {
        return text(await nineDayForecast())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "current_weather",
    "Hong Kong Observatory current weather report: temperatures and humidity by district, rainfall by district, UV index, warning message and rainfall totals.",
    {},
    async () => {
      try {
        return text(await currentWeather())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "active_warnings",
    "Active Hong Kong weather warnings from the HKO warning summary: name, code, action code, issue, update and expiry times. Reports none when no warning is in force.",
    {},
    async () => {
      try {
        return text(await activeWarnings())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "warning_details",
    "Detailed text of the active Hong Kong weather warnings (warning information API): name, code, action code and full contents. Reports none when no warning is in force.",
    {},
    async () => {
      try {
        return text(await warningDetails())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "special_weather_tips",
    "HKO special weather tips: short public tips issued for unusual or notable weather in Hong Kong. Reports none when there are no tips.",
    {},
    async () => {
      try {
        return text(await specialWeatherTips())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_mean_temperature",
    "HKO daily mean temperature records (°C) for a station and year, with optional month filter: date and value per day.",
    {
      station: z.string().min(2).max(10).default("HKO").describe("HKO station code such as HKO (Headquarters) or KP (King's Park)"),
      year: z.number().int().min(1884).max(2100).describe("Calendar year, e.g. 2026"),
      month: z.number().int().min(1).max(12).optional().describe("Optional month filter (1–12)"),
    },
    async (a) => {
      try {
        return text(await dailyClimate("mean", a.station, a.year, a.month))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_max_temperature",
    "HKO daily maximum temperature records (°C) for a station and year, with optional month filter: date and value per day.",
    {
      station: z.string().min(2).max(10).default("HKO").describe("HKO station code such as HKO (Headquarters) or KP (King's Park)"),
      year: z.number().int().min(1884).max(2100).describe("Calendar year, e.g. 2026"),
      month: z.number().int().min(1).max(12).optional().describe("Optional month filter (1–12)"),
    },
    async (a) => {
      try {
        return text(await dailyClimate("max", a.station, a.year, a.month))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_min_temperature",
    "HKO daily minimum temperature records (°C) for a station and year, with optional month filter: date and value per day.",
    {
      station: z.string().min(2).max(10).default("HKO").describe("HKO station code such as HKO (Headquarters) or KP (King's Park)"),
      year: z.number().int().min(1884).max(2100).describe("Calendar year, e.g. 2026"),
      month: z.number().int().min(1).max(12).optional().describe("Optional month filter (1–12)"),
    },
    async (a) => {
      try {
        return text(await dailyClimate("min", a.station, a.year, a.month))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
