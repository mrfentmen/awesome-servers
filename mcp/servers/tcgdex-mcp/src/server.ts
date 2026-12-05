import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { card, set, sets } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "tcgdex-mcp", version: "1.0.0" })

  server.tool(
    "list_sets",
    "List TCGdex sets, optionally filtered by name.",
    {
      query: z.string().describe("Part of a set name, like base; empty lists every set").default(""),
      limit: z.number().int().min(1).max(25).describe("How many sets to return").default(10),
    },
    async ({ query, limit }) => {
      try {
        return text(await sets(query, limit))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_set",
    "One TCGdex set with its first cards.",
    { id: z.string().describe("Set id, like swsh1 or base1") },
    async ({ id }) => {
      try {
        return text(await set(id))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_card",
    "One TCGdex card: set, rarity, category, HP and image.",
    { id: z.string().describe("Card id, like swsh1-1") },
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
