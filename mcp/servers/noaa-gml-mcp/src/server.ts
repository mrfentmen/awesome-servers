import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { annual, latest, listGases, monthly } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const gasSchema = z.enum(["co2", "ch4", "n2o", "sf6"]).describe("Gas key: co2, ch4, n2o or sf6")

export function createServer(): McpServer {
  const server = new McpServer({ name: "noaa-gml-mcp", version: "1.0.0" })

  server.tool(
    "list_gases",
    "List the greenhouse gases covered (CO2, CH4, N2O, SF6) with site, units, and the latest monthly and annual values.",
    {},
    async () => {
      try {
        return text(await listGases())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "latest",
    "Latest monthly concentration for a gas with uncertainty, change vs previous month, change vs same month last year, and latest annual mean.",
    { gas: gasSchema },
    async (a) => {
      try {
        return text(await latest(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "monthly",
    "Recent monthly mean concentrations for a gas, newest last. Includes seasonally adjusted value (CO2) or trend (CH4, N2O, SF6).",
    {
      gas: gasSchema,
      months: z.number().int().min(1).max(240).optional().describe("How many recent months to show (default 12)"),
    },
    async (a) => {
      try {
        return text(await monthly(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "annual",
    "Recent annual mean concentrations for a gas, with uncertainty.",
    {
      gas: gasSchema,
      years: z.number().int().min(1).max(100).optional().describe("How many recent years to show (default 10)"),
    },
    async (a) => {
      try {
        return text(await annual(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
