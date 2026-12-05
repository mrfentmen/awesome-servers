import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatMatchups, matchups } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "dota-matchups-mcp", version: "1.0.0" })

  server.tool(
    "get_hero_matchups",
    "Which heroes a Dota 2 hero wins and loses against.",
    { heroId: z.string().min(1).describe("Dota hero id, e.g. 1 for Anti-Mage") },
    async ({ heroId }) => {
      try {
        return text(formatMatchups(await matchups(heroId)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
