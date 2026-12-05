import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { news, newsForApps } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-news-mcp", version: "1.0.0" })

  server.tool(
    "get_news",
    "The latest Steam news and patch notes for one app, newest first.",
    {
      appid: z.string().min(1).describe("Steam app id, or a store or community URL"),
      count: z.number().int().min(1).max(50).default(10),
      maxlength: z.number().int().min(0).max(2000).default(300).describe("Characters of each post, 0 for all"),
      body: z.boolean().default(false).describe("Include the text of each post"),
    },
    async ({ appid, count, maxlength, body }) => {
      try {
        return text(await news(appid, count, maxlength, body))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_news_for_apps",
    "The newest post for several Steam apps at once, one line per app.",
    {
      appids: z.array(z.string().min(1)).min(1).max(20).describe("Steam app ids or URLs"),
      count: z.number().int().min(1).max(10).default(1),
    },
    async ({ appids, count }) => {
      try {
        return text(await newsForApps(appids, count))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
