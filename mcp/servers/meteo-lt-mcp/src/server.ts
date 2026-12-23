import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  hydroObservations,
  latestObservations,
  listHydroStations,
  listPlaces,
  listStations,
  observationsByDate,
  placeForecast,
  placeInfo,
  stationInfo,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "meteo-lt-mcp", version: "1.0.0" })

  server.tool(
    "list_stations",
    "List Lithuanian meteorological stations from the meteo.lt open data API with station code, name and coordinates. Optional filter on code or name. Keyless.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by station code or name, e.g. vilnius or kaunas"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum rows to return (default 50, max 200)"),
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
    "station_info",
    "Details for one Lithuanian meteorological station: code, name, station type and coordinates.",
    { station: z.string().min(2).max(60).describe("Station code such as vilniaus-ams (see list_stations)") },
    async (a) => {
      try {
        return text(await stationInfo(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "latest_observations",
    "Latest live observation at one Lithuanian weather station: air temperature, feels-like temperature, wind speed, gust and direction, humidity, pressure, precipitation, cloud cover, snow depth and condition.",
    { station: z.string().min(2).max(60).describe("Station code such as vilniaus-ams (see list_stations)") },
    async (a) => {
      try {
        return text(await latestObservations(a.station))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "observations_by_date",
    "Hourly weather observations at one Lithuanian station for a chosen date (UTC): temperature, feels-like, wind and gust, humidity, pressure, precipitation, cloud cover, snow and condition.",
    {
      station: z.string().min(2).max(60).describe("Station code such as vilniaus-ams"),
      date: z.string().min(10).max(10).describe("Date as YYYY-MM-DD, e.g. 2026-12-22"),
    },
    async (a) => {
      try {
        return text(await observationsByDate(a.station, a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_places",
    "List the Lithuanian places that have meteo.lt forecasts: code, name, administrative division and coordinates. Optional filter by code, name or municipality.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by place code, name or municipality, e.g. vilnius"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum rows to return (default 50, max 200)"),
    },
    async (a) => {
      try {
        return text(await listPlaces(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "place_info",
    "Details for one forecast place: code, name, administrative division, country and coordinates.",
    { place: z.string().min(2).max(60).describe("Place code such as vilnius (see list_places)") },
    async (a) => {
      try {
        return text(await placeInfo(a.place))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "place_forecast",
    "Hourly long-term forecast for a Lithuanian place: temperature, feels-like, wind direction and speed with gusts, humidity, pressure, precipitation and condition.",
    {
      place: z.string().min(2).max(60).describe("Place code such as vilnius or kaunas (see list_places)"),
      hours: z.number().int().min(1).max(48).default(12).describe("Number of hourly forecast steps to return (default 12, max 48)"),
    },
    async (a) => {
      try {
        return text(await placeForecast(a.place, a.hours))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_hydro_stations",
    "List Lithuanian hydrological stations with code, name, river or water body and coordinates. Optional filter on code, name or water body.",
    {
      query: z.string().min(1).max(60).optional().describe("Filter by station code, name or water body, e.g. nemunas"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum rows to return (default 50, max 200)"),
    },
    async (a) => {
      try {
        return text(await listHydroStations(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hydro_observations",
    "Hourly hydrological measurements at one Lithuanian station for a date (UTC): water level and water temperature.",
    {
      station: z.string().min(2).max(60).describe("Hydrological station code such as nemajunu-vms (see list_hydro_stations)"),
      date: z.string().min(10).max(10).describe("Date as YYYY-MM-DD, e.g. 2026-12-22"),
    },
    async (a) => {
      try {
        return text(await hydroObservations(a.station, a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
