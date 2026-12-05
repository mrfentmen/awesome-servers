import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { champions, formatChampions } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "tft-mcp", version: "1.0.0" })

  server.tool(
    "get_tft_champions",
    "Teamfight Tactics champions for a set, with cost and traits.",
    {
      setNumber: z.string().min(1).optional().describe("Set number, e.g. 17; default newest"),
      limit: z.number().int().min(1).max(200).default(60),
    },
    async ({ setNumber, limit }) => {
      try {
        const result = await champions(setNumber, limit)
        return text(formatChampions(result.set, result.list))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
