import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getHexagram, listHexagrams, searchHexagrams } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "iching-mcp", version: "1.0.0" })

  server.tool(
    "list_hexagrams",
    "List all 64 hexagrams of the I Ching (Book of Changes) with number, name, pinyin, Chinese character and trigrams.",
    {},
    async () => {
      try {
        return text(await listHexagrams())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_hexagram",
    "Read one hexagram of the I Ching by number (1-64) or name: judgment, image, six line texts and commentary where present (James Legge translation).",
    {
      number: z.number().int().min(1).max(64).optional().describe("Hexagram number, 1-64 (King Wen order)"),
      name: z.string().min(1).max(60).optional().describe("Hexagram name or pinyin, e.g. 'The Creative' or 'qian'"),
    },
    async (a) => {
      try {
        return text(await getHexagram(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_hexagrams",
    "Search the I Ching text (names, judgments, images, line texts and commentary) for a word or phrase.",
    {
      query: z.string().min(1).max(100).describe("Word or phrase to search for"),
      limit: z.number().int().min(1).max(25).optional().describe("Maximum hexagrams to show (default 10)"),
    },
    async (a) => {
      try {
        return text(await searchHexagrams(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
