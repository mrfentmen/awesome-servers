import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  datastoreQuery,
  getDataset,
  getOrganization,
  listOrganizations,
  portalStatus,
  searchDatasets,
  searchResources,
} from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "data-gov-ie-mcp", version: "1.0.0" })

  server.tool(
    "search_datasets",
    "Search datasets on Ireland's open data portal (data.gov.ie, 23,000+ datasets) by keyword, organization and resource format. Returns dataset name, title, organization, modified date, resource count, formats and tags. Keyless.",
    {
      query: z.string().min(1).max(120).optional().describe("Keyword search, e.g. air quality, housing or rainfall"),
      rows: z.number().int().min(1).max(50).default(10).describe("Rows per page (default 10, max 50)"),
      start: z.number().int().min(0).max(100000).default(0).describe("Offset into the result list (default 0)"),
      organization: z.string().min(1).max(100).optional().describe("Filter by organization slug or name, e.g. environmental-protection-agency"),
      format: z.string().min(1).max(30).optional().describe("Filter by resource format, e.g. CSV, JSON, XLSX"),
      sort: z.string().min(3).max(40).optional().describe('Sort order such as "metadata_modified desc", "score desc" or "title asc"'),
    },
    async (a) => {
      try {
        return text(await searchDatasets(a.query, a.rows, a.start, a.organization, a.format, a.sort))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_dataset",
    "Full details for one data.gov.ie dataset: title, organization, license, update frequency, dates, tags, description, notes and every resource (name, format, datastore flag, size, URL and resource id).",
    { id: z.string().min(1).max(150).describe("Dataset name or id, e.g. valuation-office-api") },
    async (a) => {
      try {
        return text(await getDataset(a.id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_organizations",
    "List organizations publishing datasets on data.gov.ie with slug, title and dataset count, sorted by dataset count. Optional filter on slug, title or description.",
    {
      query: z.string().min(1).max(100).optional().describe("Filter by organization slug, title or description"),
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum rows to return (default 50, max 200)"),
    },
    async (a) => {
      try {
        return text(await listOrganizations(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_organization",
    "Details for one data.gov.ie organization: title, id, dataset count, creation date, contact email and description.",
    { id: z.string().min(1).max(150).describe("Organization slug or id, e.g. environmental-protection-agency") },
    async (a) => {
      try {
        return text(await getOrganization(a.id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_resources",
    "Search data resources (files and API links) on data.gov.ie by resource name. Returns resource name, format, datastore availability, URL and resource id.",
    {
      query: z.string().min(1).max(100).describe("Resource name keywords, e.g. air, rainfall or housing"),
      limit: z.number().int().min(1).max(50).default(10).describe("Maximum rows to return (default 10, max 50)"),
    },
    async (a) => {
      try {
        return text(await searchResources(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "datastore_query",
    "Query rows of a datastore-enabled data.gov.ie resource by resource UUID: full-text filter, selected fields, sort, limit and offset. Returns the field names and rows.",
    {
      resource_id: z.string().min(36).max(36).describe("Resource UUID from get_dataset or search_resources (datastore: yes)"),
      limit: z.number().int().min(1).max(100).default(20).describe("Rows per page (default 20, max 100)"),
      offset: z.number().int().min(0).max(1000000).default(0).describe("Offset into the rows (default 0)"),
      q: z.string().min(1).max(100).optional().describe("Optional full-text filter on the rows"),
      fields: z.string().min(1).max(300).optional().describe("Optional comma-separated column names to return"),
      sort: z.string().min(1).max(200).optional().describe('Optional sort, e.g. "COUNTY asc" or "AVERAGE_YEAR desc"'),
    },
    async (a) => {
      try {
        return text(await datastoreQuery(a.resource_id, a.limit, a.offset, a.q, a.fields, a.sort))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "portal_status",
    "Status and metadata of the data.gov.ie portal: site title, description, URL, default locale, total dataset count and installed CKAN extensions.",
    {},
    async () => {
      try {
        return text(await portalStatus())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
