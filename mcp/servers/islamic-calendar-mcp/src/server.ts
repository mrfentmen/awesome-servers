import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  asmaAlHusna,
  gregorianToHijri,
  hijriMonth,
  hijriToGregorian,
  islamicHolidays,
  qibla,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "islamic-calendar-mcp", version: "1.0.0" })

  server.tool(
    "gregorian_to_hijri",
    "Convert a Gregorian date (YYYY-MM-DD) to the Hijri (Islamic) date, with weekday and any holidays or observances on that day.",
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
        .optional()
        .describe("Gregorian date YYYY-MM-DD (1900-2100); defaults to today"),
    },
    async (a) => {
      try {
        return text(await gregorianToHijri({ date: a.date }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hijri_to_gregorian",
    "Convert a Hijri (Islamic) date (day, month 1-12, year) to the Gregorian date, with weekday and any holidays on that day.",
    {
      day: z.number().int().min(1).max(30).describe("Hijri day of month, 1-30"),
      month: z.number().int().min(1).max(12).describe("Hijri month, 1 = Muharram ... 12 = Dhu al-Hijjah"),
      year: z.number().int().min(1).max(1600).describe("Hijri year, e.g. 1448"),
    },
    async (a) => {
      try {
        return text(await hijriToGregorian(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "islamic_holidays",
    "Major Islamic holidays for a Hijri year with their Gregorian dates: New Year, Ashura, Mawlid, Isra and Mi'raj, Ramadan, Laylat al-Qadr, Eid al-Fitr, Arafah, Eid al-Adha.",
    {
      year: z.number().int().min(1).max(1600).optional().describe("Hijri year, e.g. 1448; defaults to the current Hijri year"),
    },
    async (a) => {
      try {
        return text(await islamicHolidays({ year: a.year }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "hijri_month",
    "Calendar for one Hijri month: every day with its Gregorian date and weekday, plus any holidays or observances.",
    {
      year: z.number().int().min(1).max(1600).optional().describe("Hijri year; defaults to the current Hijri year"),
      month: z.number().int().min(1).max(12).optional().describe("Hijri month 1-12; defaults to the current Hijri month (or 1 when a year is given)"),
    },
    async (a) => {
      try {
        return text(await hijriMonth({ year: a.year, month: a.month }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "qibla",
    "Qibla direction (bearing in degrees from true north) for a latitude and longitude.",
    {
      latitude: z.number().min(-90).max(90).describe("Latitude in degrees, -90 to 90"),
      longitude: z.number().min(-180).max(180).describe("Longitude in degrees, -180 to 180"),
    },
    async (a) => {
      try {
        return text(await qibla(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "asma_al_husna",
    "The 99 Names of Allah: all names with transliteration, meaning and Arabic, or one name by its number (1-99).",
    {
      number: z.number().int().min(1).max(99).optional().describe("Show one name by number, 1-99; omit for the full list"),
    },
    async (a) => {
      try {
        return text(await asmaAlHusna({ number: a.number }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
