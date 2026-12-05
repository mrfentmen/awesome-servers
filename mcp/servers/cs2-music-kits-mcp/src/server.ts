import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatMusicKits, musicKits } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "cs2-music-kits-mcp", version: "1.0.0" })

  server.tool(
    "get_music_kits",
    "CS2 music kits with rarity and StatTrak availability.",
    { limit: z.number().int().min(1).max(200).default(50) },
    async ({ limit }) => {
      try {
        return text(formatMusicKits(await musicKits(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
