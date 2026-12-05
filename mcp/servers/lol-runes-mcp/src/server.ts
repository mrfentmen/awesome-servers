import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatRunes, runes } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "lol-runes-mcp", version: "1.0.0" })

  server.tool(
    "get_runes",
    "League of Legends runes with short descriptions.",
    {
      query: z.string().min(1).optional().describe("Rune name, e.g. conqueror"),
      limit: z.number().int().min(1).max(100).default(30),
    },
    async ({ query, limit }) => {
      try {
        return text(formatRunes(query, await runes(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
