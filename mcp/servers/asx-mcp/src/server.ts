import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getCompany, listCompanies, listIndustryGroups, searchCompanies } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "asx-mcp", version: "1.0.0" })

  server.tool(
    "list_companies",
    "List companies on the Australian Securities Exchange (ASX) directory, with ASX code and GICS industry group. Supports paging and an industry group filter. Keyless.",
    {
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum rows to return (default 20, max 100)"),
      offset: z.number().int().min(0).max(100000).default(0).describe("Row offset for paging (default 0)"),
      industry: z.string().min(1).max(60).optional().describe("Filter by GICS industry group, e.g. Materials"),
    },
    async (a) => {
      try {
        return text(await listCompanies(a.limit, a.offset, a.industry))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_companies",
    "Search ASX-listed companies by company name or ASX code (case-insensitive substring). Returns code, name and GICS industry group.",
    {
      query: z.string().min(1).max(80).describe("Company name or ASX code fragment, e.g. bhp or commonwealth"),
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum rows to return (default 20, max 100)"),
    },
    async (a) => {
      try {
        return text(await searchCompanies(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_company",
    "Look up one ASX-listed company by its ASX code (exact match, case-insensitive). Returns name, code, GICS industry group and the directory timestamp.",
    { code: z.string().min(1).max(10).describe("ASX code, e.g. BHP or CBA") },
    async (a) => {
      try {
        return text(await getCompany(a.code))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_industry_groups",
    "List all GICS industry groups used in the ASX listed companies directory, with the number of companies in each group, sorted by count.",
    {},
    async () => {
      try {
        return text(await listIndustryGroups())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
