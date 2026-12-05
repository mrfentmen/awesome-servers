import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { crates, formatCrates } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "cs2-crates-mcp", version: "1.0.0" })

  server.tool(
    "get_crates",
    "CS2 cases and capsules with a few items each.",
    { limit: z.number().int().min(1).max(100).default(20) },
    async ({ limit }) => {
      try {
        return text(formatCrates(await crates(limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
