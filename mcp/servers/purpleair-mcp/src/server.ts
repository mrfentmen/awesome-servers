import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getSensor, searchSensors, sensorHistory } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "purpleair-mcp", version: "1.0.0" })

  server.tool(
    "search_sensors",
    "Find PurpleAir air quality sensors inside a bounding box (north-west and south-east corners). Returns sensor_index, name, coordinates, PM2.5 and weather readings. Requires PURPLEAIR_API_KEY.",
    {
      nw_lat: z.number().min(-90).max(90).describe("North-west corner latitude"),
      nw_lon: z.number().min(-180).max(180).describe("North-west corner longitude"),
      se_lat: z.number().min(-90).max(90).describe("South-east corner latitude"),
      se_lon: z.number().min(-180).max(180).describe("South-east corner longitude"),
      fields: z.string().max(400).optional().describe("Optional comma-separated PurpleAir fields (default name,latitude,longitude,pm2.5_atm,humidity,temperature,last_seen,location_type)"),
      location_type: z.number().int().min(0).max(1).optional().describe("0 = outside sensors only, 1 = inside sensors only"),
      limit: z.number().int().min(1).max(200).default(25).describe("Max sensors to return (default 25)"),
    },
    async (a) => {
      try {
        return text(
          await searchSensors({
            nwLat: a.nw_lat,
            nwLon: a.nw_lon,
            seLat: a.se_lat,
            seLon: a.se_lon,
            fields: a.fields,
            locationType: a.location_type as 0 | 1 | undefined,
            limit: a.limit,
          })
        )
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_sensor",
    "Get the latest readings and details for one PurpleAir sensor by sensor_index. Requires PURPLEAIR_API_KEY.",
    {
      sensor_index: z.number().int().min(1).describe("PurpleAir sensor index, e.g. 131075"),
      fields: z.string().max(400).optional().describe("Optional comma-separated PurpleAir fields (default name,latitude,longitude,pm2.5_atm,humidity,temperature,last_seen,location_type)"),
    },
    async (a) => {
      try {
        return text(await getSensor(a.sensor_index, a.fields))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "sensor_history",
    "Get averaged historical readings for one PurpleAir sensor over the last N hours. Requires PURPLEAIR_API_KEY.",
    {
      sensor_index: z.number().int().min(1).describe("PurpleAir sensor index"),
      hours: z.number().positive().max(17520).default(24).describe("How many hours back from now (default 24). PurpleAir retention depends on average_minutes"),
      average_minutes: z.number().int().default(60).describe("Averaging period: 0, 10, 30, 60, 360 or 1440 minutes (default 60)"),
      fields: z.string().max(400).optional().describe("Optional comma-separated history fields (default pm2.5_atm)"),
    },
    async (a) => {
      try {
        return text(await sensorHistory(a.sensor_index, a.hours, a.average_minutes, a.fields))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
