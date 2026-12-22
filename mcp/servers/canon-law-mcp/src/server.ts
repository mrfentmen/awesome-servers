import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getCanon, getCanons, listSections, searchCanonLaw } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "canon-law-mcp", version: "1.0.0" })

  server.tool(
    "list_sections",
    "List the books, canon ranges and titles of the Catholic Code of Canon Law (1983) from the Vatican archive.",
    {},
    async () => {
      try {
        return text(await listSections())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_canon",
    "Read one canon of the Code of Canon Law (1983) in English from the Vatican archive, with its book, section title and source URL.",
    {
      number: z.number().int().min(1).max(1752).describe("Canon number, 1-1752"),
    },
    async (a) => {
      try {
        return text(await getCanon(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_canons",
    "Read a range of consecutive canons of the Code of Canon Law (1983) in English, up to 25 canons per call.",
    {
      from: z.number().int().min(1).max(1752).describe("First canon number"),
      to: z.number().int().min(1).max(1752).describe("Last canon number (from <= to, at most 25 canons)"),
    },
    async (a) => {
      try {
        return text(await getCanons(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_canon_law",
    "Search the text of the Code of Canon Law (1983) for a word or phrase. Searches all 1752 canons by default (first search downloads the 43 Vatican pages and may take a few seconds); pass book (1-7) to narrow it.",
    {
      query: z.string().min(2).max(80).describe("Word or phrase to find, e.g. 'excommunication' or 'acquired rights'"),
      book: z.number().int().min(1).max(7).optional().describe("Optional book number 1-7 to limit the search"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchCanonLaw(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
