import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { dailyMysteries, getMysteries, getPrayer, listPrayers, rosaryGuide } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const SET_ENUM = z.enum(["joyful", "luminous", "sorrowful", "glorious"])

export function createServer(): McpServer {
  const server = new McpServer({ name: "rosary-mcp", version: "1.0.0" })

  server.tool(
    "daily_mysteries",
    "The rosary mysteries for a date (default today) using the usual weekday pattern: Joyful on Monday and Saturday, Sorrowful on Tuesday and Friday, Glorious on Wednesday and Sunday, Luminous on Thursday.",
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
        .optional()
        .describe("Date YYYY-MM-DD; defaults to today"),
    },
    async (a) => {
      try {
        return text(dailyMysteries({ date: a.date }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_mysteries",
    "List the five mysteries of one set (joyful, luminous, sorrowful or glorious) with scripture references and a short meditation.",
    {
      set: SET_ENUM.describe("Mystery set: joyful, luminous, sorrowful or glorious"),
    },
    async (a) => {
      try {
        return text(getMysteries({ set: a.set }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_prayer",
    "Full text of a rosary prayer: Sign of the Cross, Apostles' Creed, Our Father, Hail Mary, Glory Be, Fatima Prayer or Hail Holy Queen.",
    {
      name: z.string().min(2).max(40).describe("Prayer name, e.g. 'Hail Mary', 'our father' or 'hail holy queen'"),
    },
    async (a) => {
      try {
        return text(getPrayer({ name: a.name }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "rosary_guide",
    "Step-by-step guide to praying the full rosary: opening prayers, all five mysteries with the prayers for each decade, and the closing prayers. Uses today's mysteries unless a set or date is given.",
    {
      set: SET_ENUM.optional().describe("Optional mystery set; defaults to the set for the date"),
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
        .optional()
        .describe("Optional date YYYY-MM-DD for picking the day's mysteries"),
    },
    async (a) => {
      try {
        return text(rosaryGuide({ set: a.set, date: a.date }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_prayers",
    "List the rosary prayers, the four mystery sets and the usual weekday for each set.",
    {},
    async () => {
      try {
        return text(listPrayers())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
