import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getSpecies, listFamilies, searchSpecies } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "world-spider-catalog-mcp", version: "1.0.0" })

  server.tool(
    "search_species",
    "Search the World Spider Catalog for spider species by words in the name, author, family or distribution. All words must match. Returns family, author, year, distribution and WSC id.",
    {
      query: z.string().min(1).max(100).describe("Words to match, e.g. Actinopus caraiba, Latrodectus, Simon Brazil"),
      family: z.string().min(1).max(60).optional().describe("Optional exact family name, e.g. Actinopodidae"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum species to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchSpecies(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_species",
    "Full World Spider Catalog record for one species by its WSC id: name, author, year, family, distribution, LSID and catalog page URL.",
    { id: z.number().int().min(1).describe("World Spider Catalog species id, e.g. 6625") },
    async (a) => {
      try {
        return text(await getSpecies(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_families",
    "List all spider families in the World Spider Catalog with the number of species entries in each family.",
    {},
    async () => {
      try {
        return text(await listFamilies())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
