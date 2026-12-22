import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getHadith, getTafsir, listHadithCollections, listTafsirs, searchHadith } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "hadith-tafsir-mcp", version: "1.0.0" })

  server.tool(
    "list_hadith_collections",
    "List the hadith collections available in English: Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah, Malik, Nawawi's Forty, Qudsi and Dehlawi.",
    {},
    async () => {
      try {
        return text(await listHadithCollections())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_hadith",
    "Read one hadith by collection id and hadith number, e.g. collection='bukhari' and number=1.",
    {
      collection: z.string().min(1).max(30).describe("Collection id from list_hadith_collections, e.g. bukhari or muslim"),
      number: z.number().int().min(1).max(20000).describe("Hadith number inside the collection"),
    },
    async (a) => {
      try {
        return text(await getHadith(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_hadith",
    "Search the English text of one hadith collection for a word or phrase. Defaults to Sahih al Bukhari; pass collection to search another.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'intentions' or 'prayer times'"),
      collection: z.string().min(1).max(30).default("bukhari").describe("Collection id from list_hadith_collections"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchHadith(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_tafsirs",
    "List the English Quran tafsirs available on quran.com with their ids, authors and the default tafsir (Ibn Kathir Abridged, id 169).",
    {},
    async () => {
      try {
        return text(await listTafsirs())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_tafsir",
    "Read Quran tafsir for one verse. Give a verse key such as 1:1 or 2:255 and optionally a tafsir id from list_tafsirs (default 169, Ibn Kathir Abridged).",
    {
      verse_key: z.string().min(3).max(10).describe("Verse key in surah:ayah form, e.g. 1:1 or 2:255"),
      tafsir_id: z.number().int().min(1).max(1000).default(169).describe("Tafsir id from list_tafsirs"),
    },
    async (a) => {
      try {
        return text(await getTafsir(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
