import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  geocodePlace,
  getWorshipPlace,
  listReligionTags,
  nearbyWorshipPlaces,
  searchWorshipPlaces,
  worshipStats,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const latArg = z.number().min(-90).max(90).describe("Latitude in decimal degrees, e.g. 40.758")
const lonArg = z.number().min(-180).max(180).describe("Longitude in decimal degrees, e.g. -73.9855")
const religionArg = z.string().min(1).max(40).optional().describe("OpenStreetMap religion tag, e.g. christian, muslim, jewish, hindu, buddhist, sikh")
const denominationArg = z.string().min(1).max(40).optional().describe("OpenStreetMap denomination tag, e.g. sunni, roman_catholic, orthodox")

export function createServer(): McpServer {
  const server = new McpServer({ name: "worship-places-mcp", version: "1.0.0" })

  server.tool(
    "nearby_worship_places",
    "Find places of worship (churches, mosques, synagogues, temples, gurdwaras...) within a radius of a latitude/longitude, nearest first.",
    {
      lat: latArg,
      lon: lonArg,
      radius_m: z.number().min(50).max(10000).default(1000).describe("Search radius in metres (50-10000)"),
      religion: religionArg,
      denomination: denominationArg,
      limit: z.number().int().min(1).max(50).default(20).describe("Maximum places to show"),
    },
    async (a) => {
      try {
        return text(await nearbyWorshipPlaces(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_worship_places",
    "Geocode a place name or address, then list places of worship around it, nearest first.",
    {
      place: z.string().min(2).max(120).describe("Place name or address, e.g. 'Brooklyn, New York'"),
      radius_m: z.number().min(50).max(10000).default(3000).describe("Search radius in metres (50-10000)"),
      religion: religionArg,
      denomination: denominationArg,
      limit: z.number().int().min(1).max(50).default(20).describe("Maximum places to show"),
    },
    async (a) => {
      try {
        return text(await searchWorshipPlaces(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "geocode_place",
    "Turn a place name or address into coordinates and OpenStreetMap links, using Nominatim.",
    {
      place: z.string().min(2).max(120).describe("Place name or address, e.g. 'Times Square, New York'"),
    },
    async (a) => {
      try {
        const { text: out } = await geocodePlace(a.place)
        return text(out)
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "worship_stats",
    "Count mapped places of worship within a radius, grouped by religion and by denomination.",
    {
      lat: latArg,
      lon: lonArg,
      radius_m: z.number().min(50).max(20000).default(2000).describe("Search radius in metres (50-20000)"),
    },
    async (a) => {
      try {
        return text(await worshipStats(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_worship_place",
    "Read the full OpenStreetMap record for one feature (address, phone, website, opening hours, denomination...). Get the type and id from nearby_worship_places or search_worship_places.",
    {
      osm_type: z.enum(["node", "way", "relation"]).describe("OpenStreetMap element type"),
      osm_id: z.number().int().min(1).describe("OpenStreetMap element id, e.g. 4278223126"),
    },
    async (a) => {
      try {
        return text(await getWorshipPlace(a.osm_type, a.osm_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_religion_tags",
    "Reference list of common OpenStreetMap religion and denomination tag values to use with the filters.",
    {},
    async () => {
      try {
        return text(listReligionTags())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
