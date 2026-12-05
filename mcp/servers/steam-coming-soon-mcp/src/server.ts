import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { comingSoon, formatComingSoon } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-coming-soon-mcp", version: "1.0.0" })

  server.tool(
    "get_coming_soon",
    "Steam upcoming releases for a store country.",
    {
      country: z.string().min(1).default("us").describe("Store country code, e.g. us or gb"),
      limit: z.number().int().min(1).max(50).default(10),
    },
    async ({ country, limit }) => {
      try {
        return text(formatComingSoon(country, await comingSoon(country, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
