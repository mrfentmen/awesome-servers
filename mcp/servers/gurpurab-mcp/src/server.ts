import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  HOLIDAY_TYPES,
  calendarMeta,
  holidays,
  lookupDate,
  nanakshahiToGregorian,
  today,
  upcomingHolidays,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "gurpurab-mcp", version: "1.0.0" })

  server.tool(
    "today",
    "Today's Gregorian and Nanakshahi date, the Sikh holidays on it, and the next Gurpurab.",
    {},
    async () => {
      try {
        return text(await today())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "lookup_date",
    "Look up a Gregorian date (today, tomorrow, yesterday or YYYY-MM-DD). Returns the Nanakshahi date and holidays on it.",
    {
      date: z
        .string()
        .min(4)
        .max(10)
        .describe("today, tomorrow, yesterday, or a Gregorian date YYYY-MM-DD, e.g. 2026-11-24"),
    },
    async (a) => {
      try {
        return text(await lookupDate(a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "nanakshahi_to_gregorian",
    "Convert a Nanakshahi date (year, month 1-12, day) to its Gregorian date and list the holidays on it.",
    {
      year: z.number().int().min(1).max(1000).describe("Nanakshahi year, e.g. 558"),
      month: z.number().int().min(1).max(12).describe("Nanakshahi month: 1 = Chet ... 12 = Esfand"),
      day: z.number().int().min(1).max(31).describe("Nanakshahi day of month"),
    },
    async (a) => {
      try {
        return text(await nanakshahiToGregorian(a.year, a.month, a.day))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "holidays",
    "List holidays in a Nanakshahi year: Gurpurabs, historical days, sangrands, puranmashis and massias. Filter by type, Guru or keyword.",
    {
      year: z.number().int().min(1).max(1000).describe("Nanakshahi year, e.g. 558"),
      type: z.enum(HOLIDAY_TYPES).optional().describe("Only one holiday type"),
      gurupurab: z.boolean().optional().describe("true = only Gurpurabs; false = exclude Gurpurabs"),
      historical: z.boolean().optional().describe("true = only historical days; false = exclude them"),
      guru: z.number().int().min(1).max(11).optional().describe("Guru 1-10, or 11 for Sri Guru Granth Sahib Ji"),
      query: z.string().min(2).max(80).optional().describe("Keyword to match in the English name or description"),
      limit: z.number().int().min(1).max(200).default(40).describe("Maximum holidays to show"),
    },
    async (a) => {
      try {
        return text(await holidays(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "upcoming_holidays",
    "Upcoming Sikh holidays from a Gregorian date, optionally filtered to one Guru.",
    {
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().describe("Start date YYYY-MM-DD; defaults to today"),
      guru: z.number().int().min(1).max(11).optional().describe("Guru 1-10, or 11 for Sri Guru Granth Sahib Ji"),
      limit: z.number().int().min(1).max(100).default(5).describe("Maximum holidays to show"),
    },
    async (a) => {
      try {
        return text(await upcomingHolidays(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "calendar_meta",
    "Calendar coverage for the Gurpurab API: the last Gregorian date it has holiday data loaded for.",
    {},
    async () => {
      try {
        return text(await calendarMeta())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
