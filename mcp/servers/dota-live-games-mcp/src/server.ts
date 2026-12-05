import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatLive, liveGames } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "dota-live-games-mcp", version: "1.0.0" })

  server.tool(
    "get_live_games",
    "Dota 2 games being played right now, with score and MMR.",
    { limit: z.number().int().min(1).max(50).default(10) },
    async ({ limit }) => {
      try {
        return text(formatLive(await liveGames(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
