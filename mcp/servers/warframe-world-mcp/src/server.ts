import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { formatWorld, world } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "warframe-world-mcp", version: "1.0.0" })

  server.tool(
    "get_warframe_world",
    "Warframe world state: cycles, Void Trader and news.",
    {},
    async () => {
      try {
        return text(formatWorld(await world()))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
