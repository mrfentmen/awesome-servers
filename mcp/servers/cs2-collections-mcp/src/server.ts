import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { collections, formatCollections } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "cs2-collections-mcp", version: "1.0.0" })

  server.tool(
    "get_collections",
    "CS2 collections with item counts and samples.",
    { limit: z.number().int().min(1).max(100).default(20) },
    async ({ limit }) => {
      try {
        return text(formatCollections(await collections(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
