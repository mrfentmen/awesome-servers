import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getRecall, listRecalls, searchRecalls } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "fsis-recalls-mcp", version: "1.0.0" })

  server.tool(
    "list_recalls",
    "List USDA FSIS meat, poultry and egg recalls, newest first. Filter by year, state, classification or active status. Returns recall number, date, classification, title and establishment.",
    {
      year: z.number().int().min(1900).max(2100).optional().describe("Recall year, e.g. 2026"),
      state: z.string().max(40).optional().describe("US state name listed in the recall, e.g. Texas"),
      classification: z.string().max(40).optional().describe("Match in classification, e.g. Class I or Public Health Alert"),
      active_only: z.boolean().optional().describe("Only show active recalls"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum recalls to show (default 20)"),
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
    "Search USDA FSIS recalls by text in title, summary, reason, establishment, product items, states or recall number. Newest first.",
    {
      query: z.string().min(1).max(100).describe("Word or phrase to search for, e.g. listeria"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum recalls to show (default 20)"),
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
    "Read one USDA FSIS recall by recall number: status, classification, establishment, states, reason, summary, product items and source link.",
    {
      recall_number: z.string().min(1).max(60).describe("Recall number from list_recalls or search_recalls, e.g. PHA-12182026-001"),
    },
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
