import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { checkProduct, getText, listTopics, searchKashrut } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "kashrut-mcp", version: "1.0.0" })

  server.tool(
    "list_topics",
    "List the 17 chapters of Mishneh Torah, Forbidden Foods (Hilchot Ma'achalot Asurot) with their topics: forbidden species, blood, meat and milk, mixtures, kashering utensils and more.",
    {},
    async () => {
      try {
        return text(listTopics())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_text",
    "Read Mishneh Torah, Forbidden Foods (Sefaria, English). Give a chapter number ('9'), a chapter and halacha ('9:1'), or a full ref ('Mishneh Torah, Forbidden Foods.9.1').",
    {
      ref: z.string().min(1).max(120).describe('Chapter ("9"), chapter:halacha ("9:1"), or full Sefaria ref'),
    },
    async (a) => {
      try {
        return text(await getText(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_kashrut",
    "Search the text of Mishneh Torah, Forbidden Foods (17 chapters) for a word or phrase, e.g. 'milk', 'blood', 'utensils' or 'nullified'. Returns chapter:halacha references.",
    {
      query: z.string().min(2).max(80).describe("Word or phrase to find"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchKashrut(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "check_product",
    "Check a food product by barcode on Open Food Facts: name, brands, labels (including whether a Kosher label appears), ingredients, allergens and categories. Not a kosher ruling; check the hechsher on the package.",
    {
      barcode: z.string().min(6).max(20).describe("Product barcode, 6 to 14 digits, e.g. 06175700"),
    },
    async (a) => {
      try {
        return text(await checkProduct(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
