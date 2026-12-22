import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { depthAt, depthAtMany, depthTransect } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const latSchema = z.number().min(-90).max(90)
const lonSchema = z.number().min(-180).max(180)
const pointSchema = z.object({ lat: latSchema, lon: lonSchema })

export function createServer(): McpServer {
  const server = new McpServer({ name: "bathymetry-mcp", version: "1.0.0" })

  server.tool(
    "depth_at",
    "Get the EMODnet mean depth or land elevation (metres) at one latitude/longitude point. Covers European seas and nearby waters.",
    {
      lat: latSchema.describe("Latitude in degrees, -90 to 90"),
      lon: lonSchema.describe("Longitude in degrees, -180 to 180"),
    },
    async (a) => {
      try {
        return text(await depthAt(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "depth_at_many",
    "Get EMODnet mean depth or land elevation for 1 to 12 latitude/longitude points in one call.",
    {
      points: z.array(pointSchema).min(1).max(12).describe("Up to 12 {lat, lon} points"),
    },
    async (a) => {
      try {
        return text(await depthAtMany(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "depth_transect",
    "Sample EMODnet mean depth or land elevation along a straight great-circle line from start to end, at 2 to 20 evenly spaced points.",
    {
      start_lat: latSchema.describe("Start latitude"),
      start_lon: lonSchema.describe("Start longitude"),
      end_lat: latSchema.describe("End latitude"),
      end_lon: lonSchema.describe("End longitude"),
      samples: z.number().int().min(2).max(20).optional().describe("Number of points along the line (default 10)"),
    },
    async (a) => {
      try {
        return text(await depthTransect(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
