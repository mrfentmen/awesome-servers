import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { callsignDistance, lookupCallsign, lookupCallsigns } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const callsignSchema = z
  .string()
  .regex(/^[A-Za-z0-9]{3,10}$/, "Use 3 to 10 letters or digits")
  .describe("Amateur radio callsign, e.g. W1AW")

export function createServer(): McpServer {
  const server = new McpServer({ name: "callsign-mcp", version: "1.0.0" })

  server.tool(
    "lookup_callsign",
    "Look up one US amateur radio callsign in FCC licence data (callook.info): licensee, operator class, address, grid, grant/expiry dates and FCC link.",
    { callsign: callsignSchema },
    async (a) => {
      try {
        return text(await lookupCallsign(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "lookup_callsigns",
    "Look up 2 to 10 US amateur radio callsigns in one call, returning one record block per callsign.",
    {
      callsigns: z.array(callsignSchema).min(2).max(10).describe("2 to 10 callsigns"),
    },
    async (a) => {
      try {
        return text(await lookupCallsigns(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "callsign_distance",
    "Compute the great-circle distance (km and miles) and initial bearing between two valid US amateur radio callsigns, using their FCC licence coordinates.",
    {
      from: callsignSchema.describe("Origin callsign"),
      to: callsignSchema.describe("Destination callsign"),
    },
    async (a) => {
      try {
        return text(await callsignDistance(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
