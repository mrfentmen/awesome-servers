import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatProMatches, proMatches } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "dota-pro-matches-mcp", version: "1.0.0" })

  server.tool(
    "get_pro_matches",
    "Recent professional Dota 2 matches with teams and league.",
    { limit: z.number().int().min(1).max(50).default(15) },
    async ({ limit }) => {
      try {
        return text(formatProMatches(await proMatches(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
