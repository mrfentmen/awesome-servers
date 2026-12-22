import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getGauge, getRiverLinks, getStageFlow, listGauges } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const gaugeIdSchema = z
  .string()
  .min(1)
  .max(20)
  .describe("Gauge LID (e.g. ARNM7) or numeric USGS ID (e.g. 13334300)")

export function createServer(): McpServer {
  const server = new McpServer({ name: "nwps-mcp", version: "1.0.0" })

  server.tool(
    "list_gauges",
    "Find US river gauges in a latitude/longitude box from NOAA NWPS. Returns LID, name, state, USGS ID, coordinates and observed stage. Filter by name or LID with query.",
    {
      min_longitude: z.number().min(-180).max(180).describe("Western edge of the box (longitude, e.g. -90.5)"),
      min_latitude: z.number().min(-90).max(90).describe("Southern edge of the box (latitude, e.g. 38.4)"),
      max_longitude: z.number().min(-180).max(180).describe("Eastern edge of the box (longitude, e.g. -90.0)"),
      max_latitude: z.number().min(-90).max(90).describe("Northern edge of the box (latitude, e.g. 38.8)"),
      query: z.string().max(100).optional().describe("Match in LID, USGS ID, gauge name or state"),
      limit: z.number().int().min(1).max(200).optional().describe("Maximum gauges to show (default 40)"),
    },
    async (a) => {
      try {
        return text(await listGauges(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_gauge",
    "Read NOAA NWPS metadata for one river gauge: name, state, office, coordinates, observed and forecast stage/flow, flood stages and historic crests.",
    { gauge_id: gaugeIdSchema },
    async (a) => {
      try {
        return text(await getGauge(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_stage_flow",
    "Read observed and forecast stage/flow time series for a NOAA NWPS river gauge. Shows the latest points and issued time.",
    {
      gauge_id: gaugeIdSchema,
      points: z.number().int().min(1).max(50).optional().describe("Number of latest points to show per series (default 8)"),
    },
    async (a) => {
      try {
        return text(await getStageFlow(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_river_links",
    "List upstream and downstream gauges on the same river with NOAA NWPS river links for a gauge.",
    { gauge_id: gaugeIdSchema },
    async (a) => {
      try {
        return text(await getRiverLinks(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
