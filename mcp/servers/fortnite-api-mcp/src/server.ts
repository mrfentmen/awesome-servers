import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { search, shop } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "fortnite-api-mcp", version: "1.0.0" })

  server.tool(
    "get_cosmetic",
    "Fortnite cosmetic: type, rarity, series, release and icon.",
    { name: z.string().describe("Exact cosmetic name, like Peely or Renegade Raider") },
    async ({ name }) => {
      try {
        return text(await search(name))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_item_shop",
    "Today's Fortnite item shop: top entries with prices.",
    {},
    async () => {
      try {
        return text(await shop())
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
