import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { feastDays, getSaint, saintOfTheDay, saintsOn, searchSaints } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "saints-mcp", version: "1.0.0" })

  server.tool(
    "saint_of_the_day",
    "Saint of the Day for a date (default today): name, full biography and the other saints remembered on that day.",
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
        .optional()
        .describe("Date YYYY-MM-DD; defaults to today"),
    },
    async (a) => {
      try {
        return text(await saintOfTheDay({ date: a.date }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "saints_on",
    "List all saints remembered on a calendar day (month 1-12, day 1-31), with ids for get_saint.",
    {
      month: z.number().int().min(1).max(12).describe("Month, 1 = January ... 12 = December"),
      day: z.number().int().min(1).max(31).describe("Day of month"),
    },
    async (a) => {
      try {
        return text(await saintsOn({ month: a.month, day: a.day }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_saint",
    "Full biography of one saint from Catholic Online, by saint id (ids come from saints_on or feast_days).",
    {
      saint_id: z.number().int().min(1).max(1000000).describe("Saint id from saints_on or feast_days, e.g. 93"),
    },
    async (a) => {
      try {
        return text(await getSaint({ saintId: a.saint_id }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_saints",
    "Search the Vatican News saints index by name or keyword; returns each saint's feast day, short summary and link.",
    {
      query: z.string().min(2).max(80).describe("Name or keyword, e.g. 'Canisius' or 'martyrs of Vietnam'"),
      limit: z.number().int().min(1).max(25).default(10).describe("Maximum matches to show"),
    },
    async (a) => {
      try {
        return text(await searchSaints({ query: a.query, limit: a.limit }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "feast_days",
    "List the saints remembered on each day of a month (the Catholic Online feast-day calendar).",
    {
      month: z.number().int().min(1).max(12).describe("Month, 1 = January ... 12 = December"),
    },
    async (a) => {
      try {
        return text(await feastDays({ month: a.month }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
