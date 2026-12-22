import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getSection, listSections, listTexts } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "jain-mcp", version: "1.0.0" })

  server.tool(
    "list_texts",
    "List the Jain texts available in English on Wikisource: the Dravyasamgraha, the Âkârâṅga Sûtra, The Heart of Jainism and Outlines of Jainism.",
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
    "list_sections",
    "List the chapters or sections of one Jain text with their section numbers.",
    {
      text: z.enum(["dravyasamgraha", "acaranga-sutra", "heart-of-jainism", "outlines-of-jainism"]).describe("Text id from list_texts"),
    },
    async (a) => {
      try {
        return text(listSections(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_section",
    "Read one chapter or section of a Jain text in English translation from Wikisource.",
    {
      text: z.enum(["dravyasamgraha", "acaranga-sutra", "heart-of-jainism", "outlines-of-jainism"]).describe("Text id from list_texts"),
      section: z.number().int().min(1).max(100).describe("Section number from list_sections"),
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
