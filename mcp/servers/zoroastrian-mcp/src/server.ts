import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { dailyVerse, getText, glossary, listWorks, randomVerse, searchScriptures } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "zoroastrian-mcp", version: "1.0.0" })

  server.tool(
    "list_works",
    "List the Zoroastrian texts available from avesta.org with their work ids and chapter ranges.",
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
    "get_text",
    "Read an English Zoroastrian text from avesta.org: Yasna, Gathas, Visperad, Vendidad, Yashts, Sirozas, Afrinagans or fragments. Give a work id and, for multi-chapter works, a chapter number. Without a chapter it lists the chapters.",
    {
      work: z.string().min(2).max(40).describe("Work id from list_works, e.g. yasna, gathas, vendidad, mihr_yasht"),
      chapter: z.number().int().min(0).max(200).optional().describe("Chapter number, e.g. 28 for Yasna 28 or 10 for Vendidad 10"),
    },
    async (a) => {
      try {
        return text(await getText(a.work, a.chapter))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_scriptures",
    "Find a word or phrase in the Avesta. Searches Yasna, Visperad and Vendidad by default; pass work to search one work such as a Yasht or the Gathas.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'Amesha Spenta' or 'Mithra'"),
      work: z.string().min(2).max(40).optional().describe("Optional work id to search only that work"),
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

  server.tool(
    "glossary",
    "Look up a Zoroastrian term in the avesta.org glossary (e.g. Asha, Ahura Mazda, Amesha Spenta, Saoshyant).",
    {
      query: z.string().min(2).max(80).describe("Term to look up"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum entries to show"),
    },
    async (a) => {
      try {
        return text(await glossary(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_verse",
    "Return a verse from the Gathas picked by date (UTC). The same date always gives the same verse.",
    {
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().describe("Optional date YYYY-MM-DD; defaults to today (UTC)"),
    },
    async (a) => {
      try {
        return text(await dailyVerse(a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "random_verse",
    "Return a random verse from the Gathas (Yasna 28–34, 43–51, 53).",
    {},
    async () => {
      try {
        return text(await randomVerse())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
