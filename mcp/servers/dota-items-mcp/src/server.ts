import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatItems, items } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "dota-items-mcp", version: "1.0.0" })

  server.tool(
    "get_items",
    "Dota 2 items with cost, quality and abilities.",
    {
      query: z.string().min(1).optional().describe("Item name or slug, e.g. blink"),
      limit: z.number().int().min(1).max(100).default(20),
    },
    async ({ query, limit }) => {
      try {
        return text(formatItems(query, await items(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
