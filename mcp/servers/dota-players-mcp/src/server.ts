import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatPlayer, player } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "dota-players-mcp", version: "1.0.0" })

  server.tool(
    "get_player",
    "Dota 2 player profile: name, rank, MMR and top heroes.",
    { accountId: z.string().min(1).describe("Steam account id, e.g. 86745912") },
    async ({ accountId }) => {
      try {
        return text(formatPlayer(await player(accountId)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
