import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatStatus, status } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "minecraft-server-mcp", version: "1.0.0" })

  server.tool(
    "get_server_status",
    "Online state, player count and version for a Minecraft server.",
    { host: z.string().min(1).describe("Address, e.g. mc.hypixel.net or play.example.net:25565") },
    async ({ host }) => {
      try {
        return text(formatStatus(await status(host)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
