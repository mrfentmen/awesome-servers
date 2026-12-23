import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { listFormats, listGrids, listLayers, mapUrl } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "gebco-mcp", version: "1.0.0" })

  server.tool(
    "list_layers",
    "List the layers published by the GEBCO Web Map Service (GEBCO_LATEST, GEBCO_LATEST_2, GEBCO_LATEST_3, bathymetry, TID grids, ...) with titles and queryable flag.",
    {},
    async () => {
      try {
        return text(await listLayers())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_grids",
    "List the bathymetry grids available from the GEBCO download portal (GEBCO 2019–2026, global and polar, multi-resolution) with grid id, WMS layer, bounds and description.",
    {},
    async () => {
      try {
        return text(await listGrids())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_formats",
    "List the download formats offered by the GEBCO download portal (NetCDF, GeoTIFF, ASCII, colour map / hillshade images, ...).",
    {},
    async () => {
      try {
        return text(await listFormats())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "map_url",
    "Build a GEBCO WMS GetMap image URL (PNG, EPSG:4326) for a bounding box and layer name from list_layers. Returns the ready-to-fetch URL; the image shows GEBCO colour-shaded elevation, not numeric values.",
    {
      layer: z.string().min(3).max(60).describe("WMS layer name from list_layers, e.g. GEBCO_LATEST_2 (case-sensitive)"),
      lat_min: z.number().min(-90).max(90).describe("Southern latitude in degrees"),
      lon_min: z.number().min(-180).max(180).describe("Western longitude in degrees"),
      lat_max: z.number().min(-90).max(90).describe("Northern latitude in degrees"),
      lon_max: z.number().min(-180).max(180).describe("Eastern longitude in degrees"),
      width: z.number().int().min(64).max(4096).default(1024).describe("Image width in pixels (default 1024)"),
      height: z.number().int().min(64).max(4096).default(1024).describe("Image height in pixels (default 1024)"),
    },
    async (a) => {
      try {
        return text(await mapUrl(a.layer, a.lat_min, a.lon_min, a.lat_max, a.lon_max, a.width, a.height))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
