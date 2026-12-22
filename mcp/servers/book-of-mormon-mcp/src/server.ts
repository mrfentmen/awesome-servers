import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getChapter, listBooks, searchScriptures } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "book-of-mormon-mcp", version: "1.0.0" })

  server.tool(
    "list_books",
    "List the 15 books of the Book of Mormon with their chapter counts, from 1 Nephi to Moroni.",
    {},
    async () => {
      try {
        return text(listBooks())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_chapter",
    "Read one chapter of the Book of Mormon (1830 edition). Give a book number from list_books (1–15) and a chapter number.",
    {
      book: z.number().int().min(1).max(15).describe("Book number from list_books, e.g. 1 for 1 Nephi"),
      chapter: z.number().int().min(1).max(63).describe("Chapter number within the book"),
    },
    async (a) => {
      try {
        return text(await getChapter({ book: a.book, chapter: a.chapter }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_scriptures",
    "Find a word or phrase across the Book of Mormon. Returns matching verses with references.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'faith' or 'still small voice'"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchScriptures(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
