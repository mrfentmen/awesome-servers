import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatGraffiti, graffiti } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "cs2-graffiti-mcp", version: "1.0.0" })

  server.tool(
    "get_graffiti",
    "CS2 graffiti with rarity and type.",
    { limit: z.number().int().min(1).max(500).default(50) },
    async ({ limit }) => {
      try {
        return text(formatGraffiti(await graffiti(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
