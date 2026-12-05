import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { cards, formatCards } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "yugioh-cards-mcp", version: "1.0.0" })

  server.tool(
    "get_yugioh_cards",
    "Yu-Gi-Oh! cards with type, race and stats.",
    {
      query: z.string().min(1).optional().describe("Card name, e.g. dark magician"),
      limit: z.number().int().min(1).max(100).default(20),
    },
    async ({ query, limit }) => {
      try {
        return text(formatCards(query, await cards(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
