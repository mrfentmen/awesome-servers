import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getScene, listCollections, searchScenes } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const collectionSchema = z.string().min(1).max(64).describe("Collection id from list_collections, e.g. sentinel-2-l2a or landsat-c2-l2")

export function createServer(): McpServer {
  const server = new McpServer({ name: "earth-search-mcp", version: "1.0.0" })

  server.tool(
    "list_collections",
    "List the satellite data collections in the Element 84 Earth Search STAC API (Sentinel-2, Sentinel-1, Landsat, NAIP, DEMs).",
    {},
    async () => {
      try {
        return text(await listCollections())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_scenes",
    "Search satellite scenes in a longitude/latitude box. Filter by collection, date range and maximum cloud cover. Returns scene ids, times, cloud cover and platforms.",
    {
      collection: collectionSchema,
      west: z.number().min(-180).max(180).describe("Western longitude of the box"),
      south: z.number().min(-90).max(90).describe("Southern latitude of the box"),
      east: z.number().min(-180).max(180).describe("Eastern longitude of the box"),
      north: z.number().min(-90).max(90).describe("Northern latitude of the box"),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Earliest scene date (YYYY-MM-DD)"),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Latest scene date (YYYY-MM-DD)"),
      max_cloud_cover: z.number().min(0).max(100).optional().describe("Maximum cloud cover percent (0-100)"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum scenes to show (default 10)"),
    },
    async (a) => {
      try {
        return text(await searchScenes(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_scene",
    "Read one satellite scene from Earth Search: datetime, platform, cloud cover, bbox, source link and asset download links.",
    {
      collection: collectionSchema,
      item_id: z.string().min(1).max(200).describe("Scene id from search_scenes"),
    },
    async (a) => {
      try {
        return text(await getScene(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
