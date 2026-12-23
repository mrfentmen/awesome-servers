import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  hydroStation,
  hydroStations,
  hydrologyWarnings,
  meteoStation,
  meteoStations,
  synopObservations,
  weatherWarnings,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "imgw-mcp", version: "1.0.0" })

  server.tool(
    "synop_observations",
    "Current IMGW synoptic observations across Poland: temperature, wind speed and direction, humidity, precipitation and pressure for each synoptic station. Optional station filter by name or id. Keyless.",
    { station: z.string().min(1).max(60).optional().describe("Station name or id filter, e.g. Białystok or 12295") },
    async (a) => {
      try {
        return text(await synopObservations(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "meteo_stations",
    "IMGW meteorological stations with current measurements and coordinates (788 stations): air and ground temperature, wind, gust, humidity and 10-minute precipitation. Optional filter by code or name.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by station code or name, e.g. WŁODAWA"),
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum rows to return (default 20, max 100)"),
    },
    async (a) => {
      try {
        return text(await meteoStations(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "meteo_station",
    "Detailed IMGW meteorological station record: coordinates, elevation, founding year and every measurement with its timestamp.",
    { code: z.string().min(1).max(60).describe("Station code (e.g. 351230497) or exact station name (e.g. WŁODAWA)") },
    async (a) => {
      try {
        return text(await meteoStation(a.code))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hydro_stations",
    "IMGW hydrological stations with current river measurements (913 stations): water level with warning and alarm levels, flow, water temperature, ice and overgrowth, plus coordinates. Optional filters by text, river and voivodeship.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter on station id, name, river or voivodeship"),
      river: z.string().min(1).max(60).optional().describe("Filter by river name, e.g. Wisła"),
      voivodeship: z.string().min(1).max(60).optional().describe("Filter by voivodeship, e.g. mazowieckie"),
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum rows to return (default 20, max 100)"),
    },
    async (a) => {
      try {
        return text(await hydroStations(a.query, a.limit, a.river, a.voivodeship))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hydro_station",
    "Detailed IMGW hydrological station record: river, voivodeship, coordinates, gauge levels, water level, flow, water temperature, ice and overgrowth with timestamps.",
    { id: z.string().min(1).max(60).describe("Station id (e.g. 151140030) or exact station name (e.g. Przewoźniki)") },
    async (a) => {
      try {
        return text(await hydroStation(a.id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "weather_warnings",
    "Active IMGW meteorological warnings for Poland: level, event, probability, office, validity window and description. Reports none when no warning is in force.",
    {},
    async () => {
      try {
        return text(await weatherWarnings())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hydrology_warnings",
    "Active IMGW hydrological warnings for Poland: level, event, probability, office, validity window and description. Reports none when no warning is in force.",
    {},
    async () => {
      try {
        return text(await hydrologyWarnings())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
