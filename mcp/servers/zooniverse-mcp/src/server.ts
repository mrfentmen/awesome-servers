import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getProject, listSubjectSets, listWorkflows, searchProjects } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const pageSchema = z.number().int().min(1).max(100).optional().describe("Result page (default 1)")
const pageSizeSchema = z.number().int().min(1).max(20).optional().describe("Results per page (default 10, max 20)")

export function createServer(): McpServer {
  const server = new McpServer({ name: "zooniverse-mcp", version: "1.0.0" })

  server.tool(
    "search_projects",
    "Search Zooniverse citizen science projects by keyword. Returns project id, name, slug, classifications, subjects, languages and a short description.",
    {
      query: z.string().min(1).max(100).describe("Keyword to search for, e.g. galaxy, climate, penguins"),
      page: pageSchema,
      page_size: pageSizeSchema,
    },
    async (a) => {
      try {
        return text(await searchProjects(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_project",
    "Details of one Zooniverse project by numeric id or slug: stats, languages, tags, dates, description, introduction and URL.",
    {
      project_id: z
        .string()
        .min(1)
        .max(120)
        .describe("Numeric project id (e.g. 1879) or slug (e.g. zooniverse/galaxy-zoo)"),
    },
    async (a) => {
      try {
        return text(await getProject(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_workflows",
    "Workflows of a Zooniverse project: id, name, active status, first task, task keys, classification and subject counts, created and finished dates.",
    {
      project_id: z.string().min(1).max(20).describe("Numeric Zooniverse project id, e.g. 1879"),
      page: pageSchema,
      page_size: pageSizeSchema,
    },
    async (a) => {
      try {
        return text(await listWorkflows(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_subject_sets",
    "Subject sets of a Zooniverse project: id, name, subject count, creation date and metadata.",
    {
      project_id: z.string().min(1).max(20).describe("Numeric Zooniverse project id, e.g. 1879"),
      page: pageSchema,
      page_size: pageSizeSchema,
    },
    async (a) => {
      try {
        return text(await listSubjectSets(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
