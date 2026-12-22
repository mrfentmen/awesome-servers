import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  getDhammapadaChapter,
  getSutta,
  listCollections,
  listDhammapadaChapters,
  listSuttas,
  searchDhammapada,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "buddhist-scripture-mcp", version: "1.0.0" })

  server.tool(
    "list_collections",
    "List the SuttaCentral collections available in Bhikkhu Sujato's English translation: Dīgha, Majjhima, Saṃyutta, Aṅguttara, Khuddaka Nikāya and the Dhammapada.",
    {},
    async () => {
      try {
        return text(listCollections())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_suttas",
    "List the suttas in one SuttaCentral collection (dn, mn, sn, an, kn or dhp), with sutta ids, acronyms and titles. Supports paging for big collections.",
    {
      collection: z.enum(["dn", "mn", "sn", "an", "kn", "dhp"]).describe("Collection id from list_collections"),
      limit: z.number().int().min(1).max(100).default(40).describe("Maximum suttas to show"),
      offset: z.number().int().min(0).max(100000).default(0).describe("Number of suttas to skip"),
    },
    async (a) => {
      try {
        return text(await listSuttas(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_sutta",
    "Read a sutta in English from SuttaCentral (Bhikkhu Sujato translation). Give a sutta id such as dn1, mn1, sn1.1, an1.1 or dhp1-20.",
    {
      uid: z.string().min(2).max(25).describe("SuttaCentral sutta id, e.g. dn1, mn1, sn1.1, dhp1-20"),
    },
    async (a) => {
      try {
        return text(await getSutta({ uid: a.uid }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_dhammapada_chapters",
    "List the 26 chapters of the Dhammapada (F. Max Müller translation) with their titles and verse counts.",
    {},
    async () => {
      try {
        return text(await listDhammapadaChapters())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_dhammapada_chapter",
    "Read one chapter of the Dhammapada (F. Max Müller translation) with all its numbered verses. Chapter numbers run from 1 to 26.",
    {
      chapter: z.number().int().min(1).max(26).describe("Chapter number from list_dhammapada_chapters"),
    },
    async (a) => {
      try {
        return text(await getDhammapadaChapter({ chapter: a.chapter }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_dhammapada",
    "Find a word or phrase in the Dhammapada. Returns matching verses with references.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'anger' or 'mind'"),
      limit: z.number().int().min(1).max(20).default(5).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchDhammapada(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
