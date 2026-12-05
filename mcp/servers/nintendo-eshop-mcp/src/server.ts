import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { prices } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "nintendo-eshop-mcp", version: "1.0.0" })

  server.tool(
    "get_eshop_price",
    "Nintendo eShop US prices: status, regular price and discount.",
    { ids: z.string().describe("One or more eShop title ids, comma separated, like 70010000000025") },
    async ({ ids }) => {
      try {
        return text(await prices(ids))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
