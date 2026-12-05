import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { agents, formatAgents } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "cs2-agents-mcp", version: "1.0.0" })

  server.tool(
    "get_agents",
    "CS2 agents with rarity and team.",
    { limit: z.number().int().min(1).max(200).default(50) },
    async ({ limit }) => {
      try {
        return text(formatAgents(await agents(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
