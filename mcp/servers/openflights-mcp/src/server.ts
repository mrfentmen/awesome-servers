import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { airportDetails, airportRoutes, searchAirlines, searchAirports } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "openflights-mcp", version: "1.0.0" })

  server.tool(
    "search_airports",
    "Search the OpenFlights airport database by name, city, country, IATA or ICAO code. Returns code, name, city, country and coordinates.",
    {
      query: z.string().min(1).max(80).describe("Search text or exact IATA/ICAO code, e.g. Heathrow, Nairobi or LHR"),
      limit: z.number().int().min(1).max(50).default(20).describe("Maximum airports to return (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchAirports(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "airport",
    "Full OpenFlights details for one airport by IATA or ICAO code: name, city, country, coordinates, altitude, timezone and type.",
    { code: z.string().min(3).max(4).describe("IATA or ICAO code, e.g. LHR or EGLL") },
    async (a) => {
      try {
        return text(await airportDetails(a.code))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_airlines",
    "Search the OpenFlights airline database by name, alias, callsign, IATA or ICAO code. Returns code, name, callsign, country and active status.",
    {
      query: z.string().min(1).max(80).describe("Search text or exact IATA/ICAO code, e.g. British Airways or BA"),
      limit: z.number().int().min(1).max(50).default(20).describe("Maximum airlines to return (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchAirlines(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "airport_routes",
    "OpenFlights airline routes that start or end at one airport: airline code, source and destination airports, stops, equipment and codeshare flag.",
    {
      code: z.string().min(3).max(4).describe("IATA or ICAO airport code, e.g. LHR or JFK"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum routes to return (default 50)"),
    },
    async (a) => {
      try {
        return text(await airportRoutes(a.code, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
