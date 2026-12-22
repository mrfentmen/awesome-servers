import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getRecall, listRecalls, searchRecalls } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")

export function createServer(): McpServer {
  const server = new McpServer({ name: "recalls-mcp", version: "1.0.0" })

  server.tool(
    "list_recalls",
    "List US consumer product recalls published by the CPSC in a date range (default: last 30 days), newest first.",
    {
      start_date: dateSchema.optional().describe("First recall date YYYY-MM-DD (default: 30 days before end_date)"),
      end_date: dateSchema.optional().describe("Last recall date YYYY-MM-DD (default: today, UTC)"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum recalls to show (default 10)"),
    },
    async (a) => {
      try {
        return text(await listRecalls(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_recalls",
    "Search CPSC recalls by keyword in the title, description, product, hazard, injury and remedy text. Defaults to the last 365 days. All words must appear.",
    {
      query: z.string().min(1).max(100).describe("Keyword or phrase, e.g. swing or lithium battery"),
      start_date: dateSchema.optional().describe("First recall date YYYY-MM-DD (default: 365 days before end_date)"),
      end_date: dateSchema.optional().describe("Last recall date YYYY-MM-DD (default: today, UTC)"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum recalls to show (default 10)"),
    },
    async (a) => {
      try {
        return text(await searchRecalls(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_recall",
    "Get full CPSC recall details by recall number: title, date, description, products, hazards, injuries, remedies, manufacturers, images, consumer contact and source URL.",
    { recall_number: z.string().min(2).max(20).describe("CPSC recall number, e.g. 27137") },
    async (a) => {
      try {
        return text(await getRecall(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
