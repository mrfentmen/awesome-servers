import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { cards, formatCards } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "mtg-scryfall-mcp", version: "1.0.0" })

  server.tool(
    "search_mtg_cards",
    "Search Magic: The Gathering cards with Scryfall syntax.",
    {
      query: z.string().min(1).describe("Scryfall query, e.g. lightning bolt or set:mkm"),
      limit: z.number().int().min(1).max(70).default(20),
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
