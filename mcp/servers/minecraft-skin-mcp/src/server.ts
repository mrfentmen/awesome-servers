import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatSkin, skin } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "minecraft-skin-mcp", version: "1.0.0" })

  server.tool(
    "get_minecraft_skin",
    "Skin and cape texture links for a Minecraft player.",
    { player: z.string().min(1).describe("Player name or UUID, e.g. Notch") },
    async ({ player }) => {
      try {
        return text(formatSkin(await skin(player)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
