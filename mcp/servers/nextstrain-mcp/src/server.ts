import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getDataset, listDatasets, listTips } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const prefixSchema = z
  .string()
  .min(2)
  .max(160)
  .describe("Dataset prefix, e.g. seasonal-flu/h3n2/ha/2y or ncov/open/global/2y (a leading nextstrain/ is ignored)")

export function createServer(): McpServer {
  const server = new McpServer({ name: "nextstrain-mcp", version: "1.0.0" })

  server.tool(
    "list_datasets",
    "List Nextstrain genomic datasets (pathogen trees on nextstrain.org), optionally filtered by a keyword in the prefix such as flu or ncov.",
    {
      query: z.string().max(60).optional().describe("Case-insensitive substring filter on the dataset prefix, e.g. flu, h3n2, ncov"),
      limit: z.number().int().min(1).max(200).optional().describe("Maximum datasets to show (default 50)"),
    },
    async (a) => {
      try {
        return text(await listDatasets(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_dataset",
    "Metadata for one Nextstrain dataset: title, update date, maintainers, provenance, description, tip count, date range and available colorings.",
    { prefix: prefixSchema },
    async (a) => {
      try {
        return text(await getDataset(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_tips",
    "List tips (samples) of a Nextstrain dataset, sorted by date. Filter by a coloring value (e.g. country=USA), by decimal-year range, and page with limit/offset.",
    {
      prefix: prefixSchema,
      color_by: z.string().max(60).optional().describe("Coloring key to display and filter on, e.g. country, clade, host (must be listed in get_dataset colorings)"),
      value: z.string().max(100).optional().describe("Exact value to match for color_by (case-insensitive), e.g. USA, Kenya"),
      year_from: z.number().optional().describe("Minimum num_date as a decimal year, e.g. 2024.5"),
      year_to: z.number().optional().describe("Maximum num_date as a decimal year, e.g. 2026.0"),
      limit: z.number().int().min(1).max(200).optional().describe("Maximum tips to show (default 20)"),
      offset: z.number().int().min(0).optional().describe("Number of matched tips to skip (default 0)"),
    },
    async (a) => {
      try {
        return text(await listTips(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
