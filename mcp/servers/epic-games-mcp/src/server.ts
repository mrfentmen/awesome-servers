import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { freeNow, freeUpcoming } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "epic-games-mcp", version: "1.0.0" })

  server.tool(
    "get_free_games",
    "Games free to keep on the Epic Games Store right now, with the end date.",
    {},
    async () => {
      try {
        return text(await freeNow())
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_upcoming_free_games",
    "Games the Epic Games Store will give away next, with the start date.",
    {},
    async () => {
      try {
        return text(await freeUpcoming())
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
