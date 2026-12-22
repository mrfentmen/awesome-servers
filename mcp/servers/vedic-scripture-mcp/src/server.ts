import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  getGitaChapter,
  getGitaVerse,
  getUpanishad,
  listGitaChapters,
  listUpanishads,
  readRigVeda,
  searchScriptures,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "vedic-scripture-mcp", version: "1.0.0" })

  server.tool(
    "list_gita_chapters",
    "List the 18 chapters of the Bhagavad Gita with their English titles, meanings and verse counts.",
    {},
    async () => {
      try {
        return text(await listGitaChapters())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_gita_chapter",
    "Show one Bhagavad Gita chapter: names, verse count and English summary. Use get_gita_verse to read individual verses.",
    {
      chapter: z.number().int().min(1).max(18).describe("Chapter number, 1-18"),
    },
    async (a) => {
      try {
        return text(await getGitaChapter(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_gita_verse",
    "Read one Bhagavad Gita verse: Sanskrit sloka, IAST transliteration and English translations from six commentators (Sivananda, Purohit Swami, Aurobindo, Adi Shankara, Gambirananda, Prabhupada).",
    {
      chapter: z.number().int().min(1).max(18).describe("Chapter number, 1-18"),
      verse: z.number().int().min(1).max(100).describe("Verse number within the chapter"),
    },
    async (a) => {
      try {
        return text(await getGitaVerse(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_upanishads",
    "List the 108 Upanishads with their ids and mantra counts.",
    {},
    async () => {
      try {
        return text(await listUpanishads())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_upanishad",
    "Read an Upanishad's details (Veda, mantra count, opening invocation) or one mantra in Sanskrit and IAST. Give a work id from list_upanishads and optionally a mantra number.",
    {
      work: z.string().min(1).max(60).describe('Upanishad id from list_upanishads, e.g. "isha"'),
      mantra: z.number().int().min(1).max(500).optional().describe("Optional mantra number; omit for the work's details"),
    },
    async (a) => {
      try {
        return text(await getUpanishad(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "read_rig_veda",
    "Read the Rig Veda (Griffith, 1896) from urantia.dev: no arguments lists the 10 books, a book alone shows its summary, and book + hymn reads that hymn's verses.",
    {
      book: z.number().int().min(1).max(10).optional().describe("Book (Mandala) 1-10"),
      hymn: z.number().int().min(1).max(191).optional().describe("Hymn number within the book; requires book"),
    },
    async (a) => {
      try {
        return text(await readRigVeda(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_scriptures",
    "Search Hindu scriptures for a word or phrase across the Rig Veda, Bhagavad Gita and Upanishads (urantia.dev editions). Pass text to search only one of them.",
    {
      query: z.string().min(2).max(100).describe("Word or phrase to find, e.g. 'fire' or 'duty'"),
      text: z.enum(["rig-veda", "bhagavad-gita", "upanishads"]).optional().describe("Optional single text to search"),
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
