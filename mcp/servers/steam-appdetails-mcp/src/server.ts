import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { details, formatDetails, formatSearch, normaliseAppId, search } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-appdetails-mcp", version: "1.0.0" })

  server.tool(
    "get_app_details",
    "Price, release date, developers, platforms and genres for one game on the Steam store.",
    { appid: z.string().min(1).describe("Steam app id, or a store URL") },
    async ({ appid }) => {
      try {
        return text(formatDetails(await details(normaliseAppId(appid))))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "search_apps",
    "Find games on the Steam store by name.",
    {
      term: z.string().min(1).describe("Game name to search for"),
      limit: z.number().int().min(1).max(25).default(10),
    },
    async ({ term, limit }) => {
      try {
        return text(formatSearch(term, await search(term, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
