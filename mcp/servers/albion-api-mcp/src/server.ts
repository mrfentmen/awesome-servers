import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatItem, item } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "albion-api-mcp", version: "1.0.0" })

  server.tool(
    "get_albion_item",
    "One Albion item: type, shop category, tier and enchantment.",
    { itemId: z.string().min(1).describe("Item id, e.g. T4_BAG or T5_2H_CLAYMORE@1") },
    async ({ itemId }) => {
      try {
        return text(formatItem(await item(itemId)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
