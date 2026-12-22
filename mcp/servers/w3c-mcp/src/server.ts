import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getSpec, listSpecs, searchSpec } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const specSchema = z
  .string()
  .min(1)
  .max(200)
  .describe("W3C TR shortname (e.g. WCAG22) or a https://www.w3.org/TR/... URL")

export function createServer(): McpServer {
  const server = new McpServer({ name: "w3c-mcp", version: "1.0.0" })

  server.tool(
    "list_specs",
    "List or filter W3C technical reports from the w3.org/TR index: shortname, title, maturity status, date and working groups. Filter by text (title, tags, group) and/or status.",
    {
      query: z.string().max(100).optional().describe("Text to match in shortname, title, tags, family or deliverers, e.g. WCAG or CSS"),
      status: z.string().max(60).optional().describe("Maturity level text, e.g. Standard, Candidate Standard, Draft Standard, Note"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum reports to show (default 25)"),
    },
    async (a) => {
      try {
        return text(await listSpecs(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_spec",
    "Read a W3C technical report as clean plain text (scripts, styles and navigation removed). Accepts a TR shortname or a full https://www.w3.org/TR/ URL.",
    { spec: specSchema },
    async (a) => {
      try {
        return text(await getSpec(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_spec",
    "Search inside one W3C technical report for a word or phrase and return short matching snippets with line context.",
    {
      spec: specSchema,
      query: z.string().min(1).max(100).describe("Word or phrase to find, e.g. color contrast"),
    },
    async (a) => {
      try {
        return text(await searchSpec(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
