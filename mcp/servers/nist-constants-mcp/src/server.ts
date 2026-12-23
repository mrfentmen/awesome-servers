import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getConstant, listConstants, searchConstants } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "nist-constants-mcp", version: "1.0.0" })

  server.tool(
    "search_constants",
    "Search NIST CODATA fundamental physical constants by words in the quantity name (all words must match). Returns value, unit and uncertainty.",
    {
      query: z.string().min(1).max(100).describe("Words in the constant name, e.g. planck, electron mass, boltzmann, speed of light"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum constants to show (default 15)"),
    },
    async (a) => {
      try {
        return text(await searchConstants(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_constant",
    "Exact value, uncertainty and unit for one NIST CODATA constant by name. Accepts an exact name or a unique substring; ambiguous names list candidates.",
    { name: z.string().min(1).max(120).describe("Constant name, e.g. Planck constant, electron mass, Boltzmann constant") },
    async (a) => {
      try {
        return text(await getConstant(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_constants",
    "List NIST CODATA fundamental constants in table order with value, unit and uncertainty. Page through with limit and offset.",
    {
      limit: z.number().int().min(1).max(100).optional().describe("Maximum constants to show (default 50)"),
      offset: z.number().int().min(0).optional().describe("Number of entries to skip (default 0)"),
    },
    async (a) => {
      try {
        return text(await listConstants(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
