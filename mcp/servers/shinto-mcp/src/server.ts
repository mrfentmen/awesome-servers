import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { findShrines, getText, listTexts, searchShrines, searchText } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "shinto-mcp", version: "1.0.0" })

  server.tool(
    "list_texts",
    "List the Shinto texts available on urantia.dev: the Kojiki (Chamberlain, 1882) and Shinto Oracles (Aston, 1905).",
    {},
    async () => {
      try {
        return text(listTexts())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_text",
    "Read a Shinto text from urantia.dev. For the Kojiki, give a section number (1-180); without one it lists the sections. For Shinto Oracles, omit the division to read all fifteen oracles.",
    {
      work: z.enum(["kojiki", "shinto-oracles"]).describe("Text id from list_texts"),
      division: z.number().int().min(1).max(200).optional().describe("Kojiki section number 1-180; optional"),
    },
    async (a) => {
      try {
        return text(await getText({ work: a.work, division: a.division }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_text",
    "Find a word or phrase in the Kojiki or Shinto Oracles. Searches both texts by default; pass work to search one text.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'Izanagi' or 'heaven'"),
      work: z.enum(["kojiki", "shinto-oracles"]).optional().describe("Optional text id to search only that text"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchText(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "find_shrines",
    "Find Shinto shrines mapped in OpenStreetMap near a latitude and longitude, sorted by distance, with name, address, website and OSM link.",
    {
      lat: z.number().min(-90).max(90).describe("Latitude, e.g. 34.9671 for Fushimi Inari"),
      lon: z.number().min(-180).max(180).describe("Longitude, e.g. 135.7727 for Fushimi Inari"),
      radius_m: z.number().min(50).max(10000).default(1000).describe("Search radius in metres (50-10000)"),
      limit: z.number().int().min(1).max(50).default(15).describe("Maximum shrines to show"),
    },
    async (a) => {
      try {
        return text(await findShrines(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_shrines",
    "Find Shinto shrines near a named place (e.g. 'Fushimi Inari, Kyoto' or 'Kyoto, Japan'): geocodes the place, then lists nearby shrines from OpenStreetMap.",
    {
      place: z.string().min(2).max(120).describe("Place name, e.g. 'Fushimi Inari, Kyoto'"),
      radius_m: z.number().min(50).max(10000).default(3000).describe("Search radius in metres (50-10000)"),
      limit: z.number().int().min(1).max(50).default(15).describe("Maximum shrines to show"),
    },
    async (a) => {
      try {
        return text(await searchShrines(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
