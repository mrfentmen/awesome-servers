import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getClosestImage, getImageHeader, getStatus, listDataSources } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "helioviewer-mcp", version: "1.0.0" })

  server.tool(
    "list_data_sources",
    "List Helioviewer solar data sources (observatory / instrument / wavelength) with sourceId, nickname and date coverage. Filter by observatory (e.g. SDO, SOHO) or keyword (e.g. AIA, 171).",
    {
      observatory: z.string().max(30).optional().describe("Observatory name, e.g. SDO, SOHO, GOES, STEREO_A"),
      keyword: z.string().max(60).optional().describe("Substring filter on the source path or nickname, e.g. AIA, LASCO, 304"),
      limit: z.number().int().min(1).max(400).optional().describe("Maximum sources to show (default 200)"),
    },
    async (a) => {
      try {
        return text(await listDataSources(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_status",
    "Status of Helioviewer instruments: latest image time, seconds behind now, status level and measurement name for each observatory.",
    {},
    async () => {
      try {
        return text(await getStatus())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_closest_image",
    "Find the Helioviewer image closest to a date/time for a data source: image id, timestamp, dimensions, pixel scale, Sun radius and distance.",
    {
      date: z.string().min(8).max(40).describe("ISO date/time, e.g. 2026-12-01T00:00:00Z, 2026-12-01 12:30 or 2026-12-01"),
      source_id: z.number().int().min(1).max(999999).describe("Helioviewer data source ID from list_data_sources, e.g. 10 (SDO AIA 171)"),
    },
    async (a) => {
      try {
        return text(await getClosestImage(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_image_header",
    "JP2/FITS metadata header for a Helioviewer image id: telescope, instrument, wavelength, observation time, exposure, dimensions and data statistics.",
    { id: z.number().int().min(1).describe("Image id from get_closest_image, e.g. 189536650") },
    async (a) => {
      try {
        return text(await getImageHeader(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
