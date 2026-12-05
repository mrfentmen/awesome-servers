import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatVersions, versions } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "minecraft-versions-mcp", version: "1.0.0" })

  server.tool(
    "get_minecraft_versions",
    "Minecraft release and snapshot versions from Mojang.",
    {
      limit: z.number().int().min(1).max(200).default(20),
      includeSnapshots: z.boolean().default(false).describe("Include snapshots as well as releases"),
    },
    async ({ limit, includeSnapshots }) => {
      try {
        return text(formatVersions(await versions(limit, includeSnapshots)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
