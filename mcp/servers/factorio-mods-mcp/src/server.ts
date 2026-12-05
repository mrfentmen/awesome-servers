import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatSearch, search } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "factorio-mods-mcp", version: "1.0.0" })

  server.tool(
    "search_mods",
    "Search the Factorio mod portal, most downloaded first.",
    {
      query: z.string().min(1).describe("What to look for, e.g. space, bob, krastorio"),
      limit: z.number().int().min(1).max(25).default(5),
    },
    async ({ query, limit }) => {
      try {
        return text(formatSearch(query, await search(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
