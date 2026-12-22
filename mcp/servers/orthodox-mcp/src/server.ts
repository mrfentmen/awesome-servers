import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getDay, getMonth, getReadings, getSaints } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const calendarSchema = z
  .enum(["gregorian", "julian", "greek-gregorian", "greek-julian"])
  .optional()
  .describe("Calendar: gregorian (default), julian, greek-gregorian or greek-julian")

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .optional()
  .describe("Date YYYY-MM-DD; defaults to today")

export function createServer(): McpServer {
  const server = new McpServer({ name: "orthodox-mcp", version: "1.0.0" })

  server.tool(
    "get_day",
    "Get the Eastern Orthodox calendar for one day: feast and fast rules, commemorated saints and the list of daily readings. Defaults to today.",
    {
      date: dateSchema,
      calendar: calendarSchema,
    },
    async (a) => {
      try {
        return text(await getDay(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_readings",
    "Read the full Eastern Orthodox Epistle and Gospel readings for one day, verse by verse. Defaults to today.",
    {
      date: dateSchema,
      calendar: calendarSchema,
    },
    async (a) => {
      try {
        return text(await getReadings(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_saints",
    "Get the saints commemorated on an Eastern Orthodox calendar day, with their lives (synaxarion stories) where available. Defaults to today.",
    {
      date: dateSchema,
      calendar: calendarSchema,
    },
    async (a) => {
      try {
        return text(await getSaints(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_month",
    "List the Eastern Orthodox calendar for a whole month: each day's title, feast level, fast rule and saints.",
    {
      year: z.number().int().min(1900).max(2100).describe("Year, e.g. 2026"),
      month: z.number().int().min(1).max(12).describe("Month, 1-12"),
      calendar: calendarSchema,
    },
    async (a) => {
      try {
        return text(await getMonth(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
