import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { app, formatApp, normaliseAppId } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "steamspy-mcp", version: "1.0.0" })

  server.tool(
    "get_app",
    "SteamSpy estimate of owners, players in two weeks and top tags.",
    { appid: z.string().min(1).describe("Steam app id, or a store URL") },
    async ({ appid }) => {
      try {
        return text(formatApp(await app(normaliseAppId(appid))))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
