import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { findPrayer, getPrayer, listSections } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`
const siddurSchema = z.enum(["ashkenaz", "sefard", "edot-hamizrach"])

export function createServer(): McpServer {
  const server = new McpServer({ name: "siddur-mcp", version: "1.0.0" })

  server.tool(
    "list_siddur_sections",
    "List the sections of a Jewish siddur (Siddur Ashkenaz, Sefard or Edot HaMizrach) with prayer counts. Pass a section name (or comma-separated path) to see its sub-sections.",
    {
      siddur: siddurSchema.default("ashkenaz").describe("Which siddur: ashkenaz (default), sefard or edot-hamizrach"),
      section: z.string().min(2).max(160).optional().describe('Optional section path to drill into, e.g. "Weekday" or "Weekday, Shacharit"'),
    },
    async (a) => {
      try {
        return text(await listSections(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "find_prayer",
    "Find siddur prayers by title or path (e.g. 'modeh ani', 'kaddish', 'lecha dodi'). Searches all three siddurim by default; returns Sefaria refs to read with get_prayer.",
    {
      query: z.string().min(2).max(80).describe("Word(s) to find in prayer titles or section paths"),
      siddur: siddurSchema.optional().describe("Optional siddur to limit the search; omit to search all three"),
      limit: z.number().int().min(1).max(25).default(10).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await findPrayer(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_prayer",
    "Read a siddur prayer in Hebrew and English from Sefaria. Give a full Sefaria ref (e.g. 'Siddur Ashkenaz, Weekday, Shacharit, Preparatory Prayers, Modeh Ani') or a comma-separated path under the chosen siddur.",
    {
      ref: z.string().min(3).max(400).describe("Full Sefaria ref, or a path like 'Weekday, Shacharit, Preparatory Prayers, Modeh Ani'"),
      siddur: siddurSchema.optional().describe("Siddur for path-style refs (default ashkenaz; ignored when the ref starts with a siddur title)"),
    },
    async (a) => {
      try {
        return text(await getPrayer(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
