import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatMarket, prices } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "albion-market-mcp", version: "1.0.0" })

  server.tool(
    "get_albion_prices",
    "Albion market sell and buy prices for one item in chosen cities.",
    {
      itemId: z.string().min(1).describe("Item id, e.g. T4_BAG"),
      locations: z.string().min(1).default("Caerleon,Bridgewatch").describe("Comma separated cities"),
    },
    async ({ itemId, locations }) => {
      try {
        return text(formatMarket(await prices(itemId, locations)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
