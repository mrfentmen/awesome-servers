import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { card, search } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "pokemontcg-mcp", version: "1.0.0" })

  server.tool(
    "search_cards",
    "Search Pokémon TCG cards with the API query syntax.",
    {
      query: z.string().describe("Card query, like name:pikachu or set.id:base1"),
      limit: z.number().int().min(1).max(20).describe("How many cards to return").default(5),
    },
    async ({ query, limit }) => {
      try {
        return text(await search(query, limit))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_card",
    "One Pokémon TCG card: set, rarity, types, HP and image.",
    { id: z.string().describe("Card id, like basep-1 or swsh1-1") },
    async ({ id }) => {
      try {
        return text(await card(id))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
