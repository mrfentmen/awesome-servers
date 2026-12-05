import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatInventory, inventory } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-inventory-mcp", version: "1.0.0" })

  server.tool(
    "get_inventory",
    "Public Steam inventory for a 64-bit Steam id.",
    {
      steamId: z.string().min(1).describe("Steam ID64, e.g. 76561198084749846"),
      appId: z.string().min(1).default("753").describe("App id, e.g. 753 for Steam items"),
      contextId: z.string().min(1).default("6").describe("Context id, e.g. 6 for Steam items"),
      limit: z.number().int().min(1).max(100).default(20),
    },
    async ({ steamId, appId, contextId, limit }) => {
      try {
        return text(formatInventory(steamId, await inventory(steamId, appId, contextId, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
