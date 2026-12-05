import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { benchmarks, formatBenchmarks } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "dota-benchmarks-mcp", version: "1.0.0" })

  server.tool(
    "get_hero_benchmarks",
    "Top professional per-minute stats for a Dota 2 hero.",
    { heroId: z.string().min(1).describe("Dota hero id, e.g. 1 for Anti-Mage") },
    async ({ heroId }) => {
      try {
        return text(formatBenchmarks(await benchmarks(heroId)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
