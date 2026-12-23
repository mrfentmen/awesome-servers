import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getDataset, searchDatasets } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "data-gov-tw-mcp", version: "1.0.0" })

  server.tool(
    "search_datasets",
    "Search the Taiwan Government Open Data Platform (data.gov.tw) by keyword. Returns dataset id, title, agency, category and last update date for each match.",
    {
      query: z.string().min(1).max(100).describe("Keyword in Traditional Chinese or English, e.g. 空氣, 房價 or transport"),
      page: z.number().int().min(1).max(1000).default(1).describe("Result page (default 1)"),
      limit: z.number().int().min(1).max(50).default(10).describe("Results per page (default 10)"),
    },
    async (a) => {
      try {
        return text(await searchDatasets(a.query, a.page, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_dataset",
    "Metadata for one data.gov.tw dataset by its numeric id: title, provider, category, license, cost, update frequency, dates, description, keywords and resources (format, download URL, row count, fields).",
    { dataset_id: z.string().min(1).max(9).describe("Numeric dataset id from search_datasets (nid), e.g. 179624") },
    async (a) => {
      try {
        return text(await getDataset(a.dataset_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
