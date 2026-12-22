import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { compareSchools, getSchool, searchSchools } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "college-scorecard-mcp", version: "1.0.0" })

  server.tool(
    "search_schools",
    "Search US colleges in the Department of Education College Scorecard by name, state and/or ownership. Returns id, location, size, admission rate and ownership.",
    {
      name: z.string().max(100).optional().describe("School name text, e.g. Harvard or Rhode Island"),
      state: z.string().regex(/^[A-Za-z]{2}$/, "Use a two-letter state code").optional().describe("Two-letter US state code, e.g. RI"),
      ownership: z.number().int().min(1).max(3).optional().describe("1 = public, 2 = private nonprofit, 3 = private for-profit"),
      page: z.number().int().min(0).optional().describe("Page number, 0-based (default 0)"),
      limit: z.number().int().min(1).max(50).optional().describe("Results per page (default 10)"),
    },
    async (a) => {
      try {
        return text(await searchSchools(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_school",
    "Get College Scorecard details for one US school by its id: location, ownership, size, admission rate, tuition, median earnings and completion rate.",
    { id: z.number().int().min(1).max(9999999).describe("College Scorecard school id from search_schools") },
    async (a) => {
      try {
        return text(await getSchool(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "compare_schools",
    "Compare 2 to 5 US schools side by side using College Scorecard data: size, admission rate, tuition, median earnings and completion rate.",
    {
      ids: z.array(z.number().int().min(1).max(9999999)).min(2).max(5).describe("2 to 5 College Scorecard school ids"),
    },
    async (a) => {
      try {
        return text(await compareSchools(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
