import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { currentPlayers, formatAchievements, formatPlayers, globalAchievements, normaliseAppId } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-players-mcp", version: "1.0.0" })

  server.tool(
    "get_current_players",
    "How many people are playing a Steam game right now.",
    { appid: z.string().min(1).describe("Steam app id, or a store URL") },
    async ({ appid }) => {
      try {
        const id = normaliseAppId(appid)
        return text(formatPlayers(id, await currentPlayers(id)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_global_achievements",
    "Global achievement unlock rates for a game, rarest first.",
    {
      appid: z.string().min(1).describe("Steam app id, or a store URL"),
      top: z.number().int().min(1).max(100).default(10),
    },
    async ({ appid, top }) => {
      try {
        const id = normaliseAppId(appid)
        return text(formatAchievements(id, await globalAchievements(id), top))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
