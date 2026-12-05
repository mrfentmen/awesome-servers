import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { news } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-news-mcp", version: "1.0.0" })

  server.tool(
    "get_news",
    "Latest Steam news posts for one game.",
    {
      appid: z.number().int().positive().describe("Steam app id, like 730 for Counter-Strike 2"),
      count: z.number().int().min(1).max(20).describe("How many news items to return").default(5),
    },
    async ({ appid, count }) => {
      try {
        return text(await news(appid, count))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
