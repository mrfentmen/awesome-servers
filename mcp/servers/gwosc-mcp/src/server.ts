import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getEvent, listCatalogs, listEvents } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "gwosc-mcp", version: "1.0.0" })

  server.tool(
    "list_catalogs",
    "List gravitational-wave event catalogs in GWOSC (GWTC, O4 discovery papers and others) with event counts.",
    {},
    async () => {
      try {
        return text(await listCatalogs())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_events",
    "Search gravitational-wave events by catalog or name text, newest first. Returns masses, SNR, distance and GPS time.",
    {
      catalog: z.string().max(60).optional().describe("Match in catalog short name, e.g. GWTC-3 or O4"),
      search: z.string().max(60).optional().describe("Match in event name or GraceDB ID, e.g. GW250114"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum events to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await listEvents(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_event",
    "Read one gravitational-wave event from GWOSC: source masses, total and chirp mass, SNR, distance, redshift, spin and false alarm rate.",
    {
      name: z.string().min(1).max(60).describe("Event common name from list_events, e.g. GW250114_082203"),
    },
    async (a) => {
      try {
        return text(await getEvent(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
