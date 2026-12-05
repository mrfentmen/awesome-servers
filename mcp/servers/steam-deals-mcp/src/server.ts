import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { newReleases, specials, topSellers } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-deals-mcp", version: "1.0.0" })

  server.tool(
    "get_specials",
    "Games on sale on the Steam store right now, with the discount and both prices.",
    { limit: z.number().int().min(1).max(50).default(15) },
    async ({ limit }) => {
      try {
        return text(await specials(limit))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_top_sellers",
    "The best selling games on the Steam store right now.",
    { limit: z.number().int().min(1).max(50).default(15) },
    async ({ limit }) => {
      try {
        return text(await topSellers(limit))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_new_releases",
    "The newest releases on the Steam store.",
    { limit: z.number().int().min(1).max(50).default(15) },
    async ({ limit }) => {
      try {
        return text(await newReleases(limit))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
