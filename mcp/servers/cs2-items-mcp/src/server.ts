import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatSkins, skins } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "cs2-items-mcp", version: "1.0.0" })

  server.tool(
    "get_skins",
    "Search CS2 skins by name or weapon, optionally by rarity.",
    {
      query: z.string().min(1).optional().describe("Skin or weapon text, e.g. AK-47 or Doppler"),
      rarity: z.string().min(1).optional().describe("Rarity name, e.g. Covert, Classified, Mil-Spec"),
      limit: z.number().int().min(1).max(50).default(10),
    },
    async ({ query, rarity, limit }) => {
      try {
        return text(formatSkins(query, rarity, await skins(query, rarity, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
