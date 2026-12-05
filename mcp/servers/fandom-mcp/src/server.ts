import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatSearch, search } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "fandom-mcp", version: "1.0.0" })

  server.tool(
    "search_wiki",
    "Search any game wiki hosted on Fandom.",
    {
      wiki: z.string().min(1).describe("Wiki subdomain, e.g. minecraft, dota2, warframe"),
      query: z.string().min(1).describe("What to look for"),
      limit: z.number().int().min(1).max(20).default(5),
    },
    async ({ wiki, query, limit }) => {
      try {
        return text(formatSearch(wiki, query, await search(wiki, query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
