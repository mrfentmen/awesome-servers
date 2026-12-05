import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatMaps, latestMaps } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "beatsaver-mcp", version: "1.0.0" })

  server.tool(
    "get_latest_maps",
    "The newest Beat Saber maps on BeatSaver.",
    { limit: z.number().int().min(1).max(20).default(10) },
    async ({ limit }) => {
      try {
        return text(formatMaps(await latestMaps(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
