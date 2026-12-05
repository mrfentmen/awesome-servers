import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { fissures, formatFissures } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "warframe-status-mcp", version: "1.0.0" })

  server.tool(
    "get_fissures",
    "Live Warframe void fissures, soonest first.",
    {
      tier: z.string().min(1).optional().describe("Lith, Meso, Neo, Axi or Requiem"),
    },
    async ({ tier }) => {
      try {
        return text(formatFissures(tier, await fissures(tier)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
