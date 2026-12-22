import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { dailyHukamnama, getAng, getLine, getShabad, searchGurbani } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "gurbani-mcp", version: "1.1.0" })

  server.tool(
    "get_ang",
    "Read an Ang (page) of Sikh scripture from GurbaniNow: Gurmukhi, transliteration and English translation for each line. Guru Granth Sahib Ji has Angs 1-1430.",
    {
      ang: z.number().int().min(1).max(10000).describe("Ang (page) number, e.g. 1 for Guru Granth Sahib Ji"),
      source: z
        .enum(["G", "D", "B", "N", "A", "U"])
        .default("G")
        .describe("Source: G Guru Granth Sahib Ji, D Sri Dasam Granth, B Bhai Gurdas Ji Vaaran, N Bhai Nand Lal Ji, A Amrit Keertan, U Uggardanti"),
    },
    async (a) => {
      try {
        return text(await getAng({ ang: a.ang, source: a.source }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_shabad",
    "Read one full shabad (hymn) by shabad id, with Ang, Guru, Raag and each line in Gurmukhi, transliteration and English.",
    {
      shabad_id: z.string().min(1).max(12).describe("Shabad id, e.g. K96"),
    },
    async (a) => {
      try {
        return text(await getShabad({ shabadId: a.shabad_id }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_line",
    "Read one line of Gurbani by line id (ids appear in Ang and shabad results): Gurmukhi, transliteration and English.",
    {
      line_id: z.string().min(1).max(12).describe("Line id, e.g. T08D"),
    },
    async (a) => {
      try {
        return text(await getLine({ lineId: a.line_id }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_hukamnama",
    "Today's Hukamnama from Darbar Sahib, Amritsar (or the archive for a date since 2002-01-01): date, Ang, Guru, Raag and the lines with English translation.",
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
        .optional()
        .describe("Optional date YYYY-MM-DD (2002-01-01 or later); defaults to today"),
    },
    async (a) => {
      try {
        return text(await dailyHukamnama({ date: a.date }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_gurbani",
    "Search Gurbani lines across Sikh sources (default Sri Guru Granth Sahib Ji) by English word, romanized word, Gurmukhi word, first letter or Ang. Returns Gurmukhi, transliteration, English and Ang/shabad info for each line.",
    {
      query: z.string().min(1).max(100).describe("Word, phrase, first letter or Ang number to search for"),
      search_type: z
        .enum(["english", "transliteration", "gurmukhi", "romanized_first_letter", "first_letter", "first_letter_start", "ang"])
        .default("english")
        .describe("How to match: English translation word, romanized Gurmukhi word, Gurmukhi full word, romanized first letter anywhere, Gurmukhi first letter anywhere, Gurmukhi first letter at word start, or Ang number"),
      source: z
        .enum(["G", "D", "B", "N", "A", "U"])
        .default("G")
        .describe("Source: G Guru Granth Sahib Ji, D Sri Dasam Granth, B Bhai Gurdas Ji Vaaran, N Bhai Nand Lal Ji, A Amrit Keertan, U Uggardanti"),
      page: z.number().int().min(1).max(1000).default(1).describe("Result page (default 1)"),
      limit: z.number().int().min(1).max(20).default(10).describe("Results per page (default 10)"),
    },
    async (a) => {
      try {
        return text(
          await searchGurbani({
            query: a.query,
            searchType: a.search_type,
            source: a.source,
            page: a.page,
            limit: a.limit,
          })
        )
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
