import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatMod, mod } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "thunderstore-mods-mcp", version: "1.0.0" })

  server.tool(
    "get_mod",
    "One Thunderstore mod package with latest version and downloads.",
    {
      namespace: z.string().min(1).describe("Package owner, e.g. BepInEx"),
      name: z.string().min(1).describe("Package name, e.g. BepInExPack"),
    },
    async ({ namespace, name }) => {
      try {
        return text(formatMod(await mod(namespace, name)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
