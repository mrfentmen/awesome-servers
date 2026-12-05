import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatScreenshots, screenshots } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steam-screenshots-mcp", version: "1.0.0" })

  server.tool(
    "get_screenshots",
    "Screenshots for a Steam app with full-size links.",
    { appId: z.string().min(1).describe("Steam app id, e.g. 570 for Dota 2") },
    async ({ appId }) => {
      try {
        return text(formatScreenshots(await screenshots(appId)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
