import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { energyData, listSeries } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "iea-mcp", version: "1.0.0" })

  server.tool(
    "list_series",
    "List the IEA statistics series available from the public API: BALANCES, OIL, GAS, RENEWABLES, PRICES and CO2.",
    {},
    async () => {
      try {
        return text(listSeries())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "energy_data",
    "IEA energy statistics for one country and series: year, flow (for example Indigenous production, Imports, Exports, Total final consumption), product (Coal, Natural gas, Oil, Renewables, Electricity, ...), value and units. Filter by years, flow and product.",
    {
      series: z.string().min(2).max(30).describe("Series code: BALANCES, OIL, GAS, RENEWABLES, PRICES or CO2"),
      country: z.string().min(2).max(60).describe("IEA country or region code, e.g. USA, CHN, DEU or OECD"),
      start_year: z.number().int().min(1960).max(2100).optional().describe("Optional first year"),
      end_year: z.number().int().min(1960).max(2100).optional().describe("Optional last year"),
      flow: z.string().min(1).max(60).optional().describe("Flow code or label substring, e.g. INDPROD, Indigenous, Imports or consumption"),
      product: z.string().min(1).max(60).optional().describe("Product code or label substring, e.g. COAL, Coal, NATGAS or Gas"),
      limit: z.number().int().min(1).max(500).default(100).describe("Maximum rows to return (default 100)"),
    },
    async (a) => {
      try {
        return text(await energyData(a.series, a.country, a.start_year, a.end_year, a.flow, a.product, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
