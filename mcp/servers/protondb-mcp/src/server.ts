import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { compatibility, formatCompatibility, normaliseAppId } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "protondb-mcp", version: "1.0.0" })

  server.tool(
    "get_linux_compatibility",
    "How well a game runs on Linux and Steam Deck, from ProtonDB reports.",
    { appid: z.string().min(1).describe("Steam app id, or a store URL") },
    async ({ appid }) => {
      try {
        return text(formatCompatibility(await compatibility(normaliseAppId(appid))))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
