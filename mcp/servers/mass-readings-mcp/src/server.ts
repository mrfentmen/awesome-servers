import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { CALENDARS, holyDays, listCalendars, liturgicalDay, massReadings, traditionalMass } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const dateArg = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .optional()
  .describe("Date YYYY-MM-DD (1900-2100); defaults to today")
const calendarArg = z
  .enum(Object.keys(CALENDARS) as [string, ...string[]])
  .default("general")
  .describe("Ordinary Form calendar: general, us, england, wales, scotland, ireland, australia or philippines")

export function createServer(): McpServer {
  const server = new McpServer({ name: "mass-readings-mcp", version: "1.0.0" })

  server.tool(
    "mass_readings",
    "Catholic Mass readings for a date: celebration, season, cycles, readings with citations and the full scripture text (optional).",
    {
      date: dateArg,
      calendar: calendarArg,
      include_text: z.boolean().default(true).describe("Include the full scripture text of each reading"),
    },
    async (a) => {
      try {
        return text(await massReadings({ date: a.date, calendar: a.calendar, includeText: a.include_text }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "liturgical_day",
    "Liturgical calendar day: celebration, rank, colours, holy day of obligation, optional memorials, season and 1962 Missal celebration.",
    {
      date: dateArg,
      calendar: calendarArg,
    },
    async (a) => {
      try {
        return text(await liturgicalDay({ date: a.date, calendar: a.calendar }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "traditional_mass",
    "Traditional Latin Mass (1962 Missal) for a date: celebration, class, commemorations and the Mass propers in English (with optional Latin).",
    {
      date: dateArg,
      include_latin: z.boolean().default(false).describe("Also show the Latin text of each proper"),
    },
    async (a) => {
      try {
        return text(await traditionalMass({ date: a.date, includeLatin: a.include_latin }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "holy_days",
    "Solemnities, feasts and holy days of obligation for a calendar and year, from the calendar's iCal feed.",
    {
      calendar: calendarArg,
      year: z.number().int().min(1900).max(2100).optional().describe("Gregorian year; defaults to the current year"),
    },
    async (a) => {
      try {
        return text(await holyDays({ calendar: a.calendar, year: a.year }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_calendars",
    "List the Ordinary Form calendars The Daily Missal offers (general Roman, US, England, Wales, Scotland, Ireland, Australia, Philippines).",
    {},
    async () => {
      try {
        return text(listCalendars())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
