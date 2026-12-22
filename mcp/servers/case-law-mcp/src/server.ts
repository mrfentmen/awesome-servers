import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getCase, listCases, listReporters, listVolumes } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const reporterSchema = z.string().min(1).max(30).describe("Reporter slug from list_reporters, e.g. us for U.S. Reports")
const volumeSchema = z.number().int().min(1).max(9999).describe("Volume number from list_volumes")

export function createServer(): McpServer {
  const server = new McpServer({ name: "case-law-mcp", version: "1.0.0" })

  server.tool(
    "list_reporters",
    "List US case-law reporters from the Caselaw Access Project (401 reporters, e.g. us = U.S. Reports). Filter by name or jurisdiction.",
    {
      query: z.string().max(100).optional().describe("Match in reporter slug, short name or full name"),
      jurisdiction: z.string().max(100).optional().describe("Match in jurisdiction name, e.g. United States or California"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum reporters to show (default 40)"),
    },
    async (a) => {
      try {
        return text(await listReporters(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_volumes",
    "List the volumes of one case-law reporter by its slug.",
    { reporter: reporterSchema },
    async (a) => {
      try {
        return text(await listVolumes(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_cases",
    "List the cases in one volume of a reporter: file name, case name, decision date, first page, citation and court.",
    {
      reporter: reporterSchema,
      volume: volumeSchema,
      limit: z.number().int().min(1).max(100).optional().describe("Maximum cases to show (default 30)"),
      offset: z.number().int().min(0).optional().describe("Number of cases to skip (default 0)"),
    },
    async (a) => {
      try {
        return text(await listCases(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_case",
    "Read one US court case from the Caselaw Access Project: citations, court, decision date and the full opinion text.",
    {
      reporter: reporterSchema,
      volume: volumeSchema,
      case: z.string().min(1).max(200).describe("Case file name from list_cases (e.g. 0001-01), its first page number, or its name"),
    },
    async (a) => {
      try {
        return text(await getCase(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
