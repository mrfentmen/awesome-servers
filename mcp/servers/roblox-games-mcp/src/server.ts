import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatGame, game } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "roblox-games-mcp", version: "1.0.0" })

  server.tool(
    "get_game",
    "Live stats for one Roblox game: players, visits, favorites and creator.",
    { universeId: z.string().min(1).describe("Roblox universe id") },
    async ({ universeId }) => {
      try {
        return text(formatGame(await game(universeId)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
