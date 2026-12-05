import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { formatRaces, formatStandings, races, standings } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "f1-data-mcp", version: "1.0.0" })

  server.tool(
    "get_races",
    "Formula 1 race calendar for a season.",
    {
      season: z.string().default("current").describe("A year, or current"),
    },
    async ({ season }) => {
      try {
        const found = await races(season)
        return text(formatRaces(found.season, found.list))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_driver_standings",
    "Formula 1 driver championship standings for a season.",
    {
      season: z.string().default("current").describe("A year, or current"),
    },
    async ({ season }) => {
      try {
        const found = await standings(season)
        return text(formatStandings(found.season, found.list))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
