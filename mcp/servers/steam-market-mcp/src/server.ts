import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatPrice, price } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-market-mcp", version: "1.0.0" })

  server.tool(
    "get_item_price",
    "Lowest, median and 24h volume for one Steam Community Market item.",
    {
      appid: z.string().min(1).describe("Steam app id, e.g. 730 for Counter-Strike 2"),
      item: z.string().min(1).describe("Market hash name, e.g. AK-47 | Redline (Field-Tested)"),
      currency: z.number().int().min(1).max(3).default(1).describe("1 = USD, 2 = GBP, 3 = EUR"),
    },
    async ({ appid, item, currency }) => {
      try {
        return text(formatPrice(await price(appid, item, currency)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
