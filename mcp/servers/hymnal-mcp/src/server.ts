import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  getHymn,
  hymnOfTheDay,
  listHymnCategories,
  listHymns,
  randomHymn,
  searchHymns,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const categoryArg = z.string().min(1).max(80).optional().describe("Optional category name, e.g. 'Praise and Worship'")

export function createServer(): McpServer {
  const server = new McpServer({ name: "hymnal-mcp", version: "1.0.0" })

  server.tool(
    "list_hymns",
    "List hymns from the 300-hymn Open Hymnal (Watchman hymnal), by number, with optional category and paging.",
    {
      category: categoryArg,
      limit: z.number().int().min(1).max(300).default(50).describe("How many hymns to show (1-300)"),
      offset: z.number().int().min(0).max(10000).default(0).describe("Start position for paging"),
    },
    async (a) => {
      try {
        return text(await listHymns(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_hymns",
    "Search hymns by title, lyric phrase or category. Case-insensitive; returns short lyric snippets.",
    {
      query: z.string().min(2).max(100).describe("Words to find in titles or lyrics, e.g. 'amazing grace'"),
      category: categoryArg,
      limit: z.number().int().min(1).max(50).default(10).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchHymns(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_hymn",
    "Get the full lyrics of one hymn, with verse and chorus labels. Pass a hymn number or (part of) a title.",
    {
      hymn: z.string().min(1).max(120).describe("Hymn number (e.g. '5') or title (e.g. 'Amazing Grace')"),
    },
    async (a) => {
      try {
        return text(await getHymn(a.hymn))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "random_hymn",
    "Pick a random hymn and return its full lyrics. Optionally restrict the pick to one category.",
    {
      category: categoryArg,
    },
    async (a) => {
      try {
        return text(await randomHymn(a.category))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_categories",
    "List hymn categories with how many hymns each holds.",
    {},
    async () => {
      try {
        return text(await listHymnCategories())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hymn_of_the_day",
    "Return a hymn picked by date (UTC). The same date always gives the same hymn.",
    {
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().describe("Optional date YYYY-MM-DD; defaults to today (UTC)"),
    },
    async (a) => {
      try {
        return text(await hymnOfTheDay(a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
