import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { listCountries, listReactors, reactorDetails } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "iaea-pris-mcp", version: "1.0.0" })

  server.tool(
    "list_countries",
    "List countries with power reactors in the IAEA Power Reactor Information System (PRIS), with their two-letter PRIS country code and region.",
    {},
    async () => {
      try {
        return text(await listCountries())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_reactors",
    "List nuclear power reactors in one country from IAEA PRIS: unit name, id, status, type, net and gross capacity, key dates and site. Optional status filter (for example Operational or Shutdown).",
    {
      country: z.string().min(2).max(2).describe("Two-letter PRIS country code, e.g. US, FR, JP (see list_countries)"),
      status: z.string().min(1).max(40).optional().describe("Status filter, e.g. Operational or Permanent Shutdown"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum reactors to return (default 50)"),
    },
    async (a) => {
      try {
        return text(await listReactors(a.country, a.status, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "reactor_details",
    "Full IAEA PRIS details for one reactor by country code and reactor id: type, status, model, site, operator, owner, capacities, construction/grid/commercial/shutdown dates.",
    {
      country: z.string().min(2).max(2).describe("Two-letter PRIS country code, e.g. US"),
      reactor_id: z.number().int().min(1).describe("PRIS reactor id, e.g. 652 (from list_reactors)"),
    },
    async (a) => {
      try {
        return text(await reactorDetails(a.country, a.reactor_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
