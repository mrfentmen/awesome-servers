import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getText, listTexts, searchText } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "chinese-classics-mcp", version: "1.0.0" })

  server.tool(
    "list_texts",
    "List the Taoist and Confucian classics available: Tao Te Ching, Analects, Chuang Tzu and the Book of Documents, with translators and notes.",
    {},
    async () => {
      try {
        return text(listTexts())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_text",
    "Read a Chinese classic from urantia.dev. Give a text id and a division number (chapter, book or part); without a division it shows the text's metadata and divisions.",
    {
      work: z.enum(["tao-te-ching", "analects", "chuang-tzu", "shu-king"]).describe("Text id from list_texts"),
      division: z.number().int().min(1).max(200).optional().describe("Chapter, book or part number; omit to list the divisions"),
    },
    async (a) => {
      try {
        return text(await getText({ work: a.work, division: a.division }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_text",
    "Find a word or phrase in the Tao Te Ching, Analects, Chuang Tzu or Book of Documents. Searches all four by default; pass work to search one text.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'water' or 'superior man'"),
      work: z
        .enum(["tao-te-ching", "analects", "chuang-tzu", "shu-king"])
        .optional()
        .describe("Optional text id to search only that text"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchText(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
