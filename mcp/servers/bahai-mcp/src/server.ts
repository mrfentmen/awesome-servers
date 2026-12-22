import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getSection, listSections, listWorks, searchWork } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const workSchema = z
  .string()
  .min(1)
  .max(60)
  .describe("Work id from list_works, e.g. kitab-i-aqdas, hidden-words, gleanings, some-answered-questions")

export function createServer(): McpServer {
  const server = new McpServer({ name: "bahai-mcp", version: "1.0.0" })

  server.tool(
    "list_works",
    "List the 32 Baháʼí works available in English from the official Baháʼí Reference Library, with work ids and authors.",
    {},
    async () => {
      try {
        return text(listWorks())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_sections",
    "List the sections of one Baháʼí work. Long sections are split into numbered parts so every part is readable in one call.",
    {
      work: workSchema,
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
    "get_section",
    "Read one section (or part of a long section) of a Baháʼí work from the official Baháʼí Reference Library.",
    {
      work: workSchema,
      section: z.number().int().min(1).max(10000).describe("Section number from list_sections"),
    },
    async (a) => {
      try {
        return text(await getSection(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_work",
    "Search inside one Baháʼí work for a word or phrase; returns matching paragraphs with their section titles.",
    {
      work: workSchema,
      query: z.string().min(1).max(100).describe("Word or phrase to search for"),
      limit: z.number().int().min(1).max(20).optional().describe("Maximum matches to show (default 8)"),
    },
    async (a) => {
      try {
        return text(await searchWork(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
