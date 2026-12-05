import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatSpells, spells } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "lol-spells-mcp", version: "1.0.0" })

  server.tool(
    "get_spells",
    "League of Legends summoner spells with cooldowns.",
    {
      query: z.string().min(1).optional().describe("Spell name, e.g. flash"),
      limit: z.number().int().min(1).max(50).default(20),
    },
    async ({ query, limit }) => {
      try {
        return text(formatSpells(query, await spells(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
