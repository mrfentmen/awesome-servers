import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { countryObservations, dailyForecast, europeObservations, seaTemperatures } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`
const placeArg = { place: z.string().min(1).max(60).optional().describe("Place filter, e.g. Zagreb, Split or Dubrovnik") }

export function createServer(): McpServer {
  const server = new McpServer({ name: "dhmz-mcp", version: "1.0.0" })

  server.tool(
    "current_observations",
    "Live DHMZ weather observations for Croatian cities and towns: temperature, weather, humidity, pressure, pressure tendency and wind. Optional place filter.",
    placeArg,
    async (a) => {
      try {
        return text(await countryObservations(a.place))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "europe_observations",
    "DHMZ reports from major European cities (Amsterdam, Ankara, Athens, ...): temperature, weather, humidity, pressure and wind. Optional place filter.",
    placeArg,
    async (a) => {
      try {
        return text(await europeObservations(a.place))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "sea_temperatures",
    "Latest Adriatic sea temperatures from DHMZ coastal stations, with the hour of the latest reading. Optional place filter.",
    placeArg,
    async (a) => {
      try {
        return text(await seaTemperatures(a.place))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_forecast",
    "DHMZ daily forecast for Croatian regions and cities: weather code, min/max temperature, wind code, plus the official forecast text. Optional place filter.",
    placeArg,
    async (a) => {
      try {
        return text(await dailyForecast(a.place))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
