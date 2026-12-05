import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatProfile, profile } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "minecraft-profile-mcp", version: "1.0.0" })

  server.tool(
    "get_profile",
    "UUID plus skin and avatar links for a Minecraft player name.",
    { name: z.string().min(1).describe("Minecraft username, e.g. Notch") },
    async ({ name }) => {
      try {
        return text(formatProfile(await profile(name)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
