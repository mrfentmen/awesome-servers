import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatTags, tags } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-tags-mcp", version: "1.0.0" })

  server.tool(
    "get_steam_tags",
    "Popular Steam store tags with ids.",
    {
      query: z.string().min(1).optional().describe("Tag name, e.g. roguelike"),
      limit: z.number().int().min(1).max(200).default(50),
    },
    async ({ query, limit }) => {
      try {
        return text(formatTags(query, await tags(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
