import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getSection, listBooks, listScriptures, listSections } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "hindu-epics-mcp", version: "1.0.0" })

  server.tool(
    "list_scriptures",
    "List the Hindu epics available: the Ramayana (Griffith translation) and the Mahabharata (Ganguli translation), with translators and notes.",
    {},
    async () => {
      try {
        return text(listScriptures())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_books",
    "List the books of the Ramayana (six kandas) or the Mahabharata (18 parvas) with their book numbers and names.",
    {
      scripture: z.enum(["ramayana", "mahabharata"]).describe("Scripture id: ramayana or mahabharata"),
    },
    async (a) => {
      try {
        return text(await listBooks(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_sections",
    "List the cantos of one Ramayana book, or the numbered sections of one Mahabharata book.",
    {
      scripture: z.enum(["ramayana", "mahabharata"]).describe("Scripture id: ramayana or mahabharata"),
      book: z.number().int().min(1).max(100).describe("Book number from list_books"),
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
    "Read one canto of the Ramayana or one section of the Mahabharata in English translation from Wikisource.",
    {
      scripture: z.enum(["ramayana", "mahabharata"]).describe("Scripture id: ramayana or mahabharata"),
      book: z.number().int().min(1).max(100).describe("Book number from list_books"),
      section: z.number().int().min(1).max(1000).describe("Canto number (Ramayana) or section number (Mahabharata) from list_sections"),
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
