import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getDish, getSpacecraft, listSpacecraft, listStations } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "nasa-dsn-mcp", version: "1.0.0" })

  server.tool(
    "list_stations",
    "Live NASA Deep Space Network status: all stations (Goldstone, Madrid, Canberra), their dishes, tracked spacecraft and active signal rates.",
    {},
    async () => {
      try {
        return text(await listStations())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_dish",
    "Read one NASA DSN antenna: station, activity, pointing, wind, tracked spacecraft, ranges and all up/down signals with band, rate and power.",
    { dish_name: z.string().min(1).max(10).describe("Dish name such as DSS26 or DSS43") },
    async (a) => {
      try {
        return text(await getDish(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_spacecraft",
    "List spacecraft currently tracked by the NASA Deep Space Network, with the dishes talking to each and their active downlink and uplink rates.",
    {},
    async () => {
      try {
        return text(await listSpacecraft())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_spacecraft",
    "Read full NASA DSN details for one spacecraft (for example JWST, MRO, KPLO, SOHO): every tracking dish, active/inactive signals, bands, rates and ranges.",
    { name: z.string().min(1).max(40).describe("Spacecraft name as shown in list_spacecraft, e.g. JWST") },
    async (a) => {
      try {
        return text(await getSpacecraft(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
