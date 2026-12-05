import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatHiscore, formatPrices, hiscore, prices } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "osrs-mcp", version: "1.0.0" })

  server.tool(
    "get_ge_prices",
    "Grand Exchange buy and sell prices for item ids.",
    { ids: z.array(z.string().min(1)).min(1).max(20).describe("Item ids, e.g. 2 for Cannonball") },
    async ({ ids }) => {
      try {
        return text(formatPrices(await prices(ids)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_hiscore",
    "Overall hiscore rank, level and xp for a player.",
    { player: z.string().min(1).describe("OSRS display name") },
    async ({ player }) => {
      try {
        return text(formatHiscore(await hiscore(player)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
