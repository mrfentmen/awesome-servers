import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatSkins, skins } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "valorant-skins-mcp", version: "1.0.0" })

  server.tool(
    "get_skins",
    "Valorant weapon skins with their tier.",
    {
      query: z.string().min(1).optional().describe("Skin name, e.g. elderflame"),
      limit: z.number().int().min(1).max(200).default(50),
    },
    async ({ query, limit }) => {
      try {
        return text(formatSkins(query, await skins(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
