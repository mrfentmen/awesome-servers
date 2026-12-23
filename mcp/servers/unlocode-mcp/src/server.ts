import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { lookupCode, searchPlaces } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "unlocode-mcp", version: "1.0.0" })

  server.tool(
    "lookup_code",
    "Look up one UN/LOCODE location by its 5-character code (country + location, e.g. USNYC, DEHAM): name, country, subdivision, status, function code, date, IATA and coordinates.",
    { code: z.string().min(5).max(9).describe("UN/LOCODE such as USNYC, US-NYC or DEHAM") },
    async (a) => {
      try {
        return text(await lookupCode(a.code))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_places",
    "Search UN/LOCODE trade and transport locations by place name (at least 2 characters) and/or two-letter country code. Returns code, name, subdivision, country and coordinates.",
    {
      query: z.string().min(2).max(80).optional().describe("Place name text, e.g. New York, Rotterdam or Shanghai"),
      country: z.string().min(2).max(2).optional().describe("Two-letter ISO country code, e.g. US, NL or CN"),
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum places to return (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchPlaces(a.query, a.country, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
