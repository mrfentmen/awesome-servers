import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { cards, formatCards } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "lor-cards-mcp", version: "1.0.0" })

  server.tool(
    "get_lor_cards",
    "Legends of Runeterra cards from the newest set.",
    {
      query: z.string().min(1).optional().describe("Card name, e.g. poro"),
      limit: z.number().int().min(1).max(200).default(40),
    },
    async ({ query, limit }) => {
      try {
        const result = await cards(query, limit)
        return text(formatCards(result.set, result.list))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
