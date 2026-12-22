import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  TRADITIONS,
  churchCalendar,
  dailyOffice,
  listTraditions,
  readingsForDate,
  searchReadings,
  todayReadings,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const traditionArg = z
  .enum(TRADITIONS)
  .describe("Tradition: rcl (Revised Common Lectionary), episcopal, rc (Roman Catholic) or bcp (BCP Daily Office)")
const dateArg = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .optional()
  .describe("Date YYYY-MM-DD; defaults to today")

export function createServer(): McpServer {
  const server = new McpServer({ name: "lectionary-mcp", version: "1.0.0" })

  server.tool(
    "today_readings",
    "Today's lectionary readings for a tradition (rcl, episcopal, rc or bcp), plus the Book of Common Prayer Daily Office readings.",
    {
      tradition: traditionArg.default("rcl"),
      tz: z
        .string()
        .min(2)
        .max(64)
        .optional()
        .describe("IANA time zone, e.g. America/New_York, to decide what 'today' is"),
    },
    async (a) => {
      try {
        return text(await todayReadings({ tradition: a.tradition, tz: a.tz }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "readings_for_date",
    "Lectionary readings for one date: season, year, day name, colour and citations for a tradition.",
    {
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").describe("Date YYYY-MM-DD, e.g. 2026-12-25"),
      tradition: traditionArg.default("rcl"),
    },
    async (a) => {
      try {
        return text(await readingsForDate({ date: a.date, tradition: a.tradition }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "daily_office",
    "Book of Common Prayer Daily Office readings (Morning and Evening Prayer) for a date.",
    {
      date: dateArg,
    },
    async (a) => {
      try {
        return text(await dailyOffice({ date: a.date }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_traditions",
    "List the lectionary traditions the API supports with their ids, names and descriptions.",
    {},
    async () => {
      try {
        return text(await listTraditions())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "church_calendar",
    "Liturgical calendar: the current RCL season and upcoming special days, or all seasons for a given year.",
    {
      year: z.number().int().min(1900).max(2100).optional().describe("Gregorian year; omit for the current season"),
    },
    async (a) => {
      try {
        return text(await churchCalendar({ year: a.year }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_readings",
    "Search the lectionary readings by keyword (e.g. 'Psalm 25' or a day name) across one or all traditions.",
    {
      query: z.string().min(2).max(80).describe("Search text, e.g. 'Psalm 25' or 'Christmas'"),
      tradition: traditionArg.optional().describe("Optional tradition filter"),
      limit: z.number().int().min(1).max(25).default(10).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchReadings({ query: a.query, tradition: a.tradition, limit: a.limit }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
