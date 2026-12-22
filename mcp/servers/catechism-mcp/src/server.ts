import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  getParagraph,
  getParagraphs,
  getSection,
  listSections,
  searchCatechism,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "catechism-mcp", version: "1.0.0" })

  server.tool(
    "get_paragraph",
    "Read one paragraph of the Catechism of the Catholic Church (numbered 1-2865), with the section title it belongs to.",
    {
      number: z.number().int().min(1).max(2865).describe("Paragraph number, 1-2865, e.g. 2559"),
    },
    async (a) => {
      try {
        return text(await getParagraph(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_paragraphs",
    "Read a range of Catechism paragraphs (up to 50 at a time), e.g. 2558 to 2565.",
    {
      start: z.number().int().min(1).max(2865).describe("First paragraph number"),
      end: z.number().int().min(1).max(2865).describe("Last paragraph number (at most 50 after start)"),
    },
    async (a) => {
      try {
        return text(await getParagraphs(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_catechism",
    "Search the full text of the Catechism for a word or phrase. The first search downloads the archive pages (~5-10 seconds), then caches them for the session.",
    {
      query: z.string().min(2).max(120).describe("Words or phrase to find, e.g. 'Eucharist' or 'prayer of petition'"),
      limit: z.number().int().min(1).max(25).default(10).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchCatechism(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_sections",
    "List the Catechism's table of contents with paragraph ranges, optionally filtered by a word in the section title.",
    {
      query: z.string().min(2).max(80).optional().describe("Optional filter on section titles, e.g. 'sacrament'"),
      limit: z.number().int().min(1).max(100).default(30).describe("Maximum sections to show"),
    },
    async (a) => {
      try {
        return text(await listSections({ query: a.query, limit: a.limit }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_section",
    "Read the paragraphs of one Catechism section. Give the title or part of it (e.g. 'The life of man'); if several match, the server lists them.",
    {
      title: z.string().min(2).max(160).describe("Full or partial section title from list_sections"),
    },
    async (a) => {
      try {
        return text(await getSection(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
