import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { achievements, players } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-players-mcp", version: "1.0.0" })

  server.tool(
    "get_player_count",
    "Live number of players in a Steam game right now.",
    { appid: z.number().int().positive().describe("Steam app id, like 730 for Counter-Strike 2") },
    async ({ appid }) => {
      try {
        return text(await players(appid))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_global_achievements",
    "Most unlocked Steam global achievements and their percentages.",
    { appid: z.number().int().positive().describe("Steam app id, like 730 for Counter-Strike 2") },
    async ({ appid }) => {
      try {
        return text(await achievements(appid))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
