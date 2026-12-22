import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getText, listTexts, searchText } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const WORK_IDS = ["poetic-edda", "prose-edda", "book-of-the-dead", "aztec-hymns", "hesiod", "homeric-hymns"] as const

export function createServer(): McpServer {
  const server = new McpServer({ name: "ancient-scriptures-mcp", version: "1.0.0" })

  server.tool(
    "list_texts",
    "List the ancient scriptures available: Poetic Edda, Prose Edda, Egyptian Book of the Dead, Aztec hymns, Hesiod and the Homeric Hymns, with translators and notes.",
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
    "Read an ancient scripture from urantia.dev. Give a text id and a division number (poem, part, chapter or hymn); without a division it shows the text's metadata and divisions.",
    {
      work: z.enum(WORK_IDS).describe("Text id from list_texts"),
      division: z.number().int().min(1).max(300).optional().describe("Poem, part, chapter or hymn number; omit to list the divisions"),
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
    "Find a word or phrase in the Poetic Edda, Prose Edda, Egyptian Book of the Dead, Aztec hymns, Hesiod or the Homeric Hymns. Searches all six by default; pass work to search one text.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'Odin' or 'the dead'"),
      work: z.enum(WORK_IDS).optional().describe("Optional text id to search only that text"),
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
