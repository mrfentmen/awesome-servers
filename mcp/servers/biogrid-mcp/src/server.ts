import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { apiVersion, listOrganisms, searchInteractions } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "biogrid-mcp", version: "1.0.0" })

  server.tool(
    "search_interactions",
    "Search BioGRID curated protein and genetic interactions by official gene symbol (one symbol or up to 10 pipe-separated symbols). Returns interacting partners, experimental system, organism taxId, PubMed id and throughput. Requires BIOGRID_API_KEY (free key at https://webservice.thebiogrid.org/).",
    {
      gene: z.string().min(1).max(200).describe('Gene symbol(s), pipe-separated, e.g. "TP53" or "STE11|NMD4"'),
      organism: z.string().max(80).default("9606").describe('Pipe-separated NCBI taxonomy IDs, or "All". Default 9606 (Homo sapiens)'),
      limit: z.number().int().min(1).max(200).default(25).describe("Max interactions to return (default 25, max 200)"),
    },
    async (a) => {
      try {
        return text(await searchInteractions({ gene: a.gene, organism: a.organism, limit: a.limit }))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "list_organisms",
    "List the organisms supported by BioGRID (NCBI taxonomy id -> organism name), optionally filtered by name or id. Requires BIOGRID_API_KEY.",
    {
      query: z.string().max(80).optional().describe("Optional text to match against organism name or exact taxonomy id"),
      limit: z.number().int().min(1).max(500).default(100).describe("Max organisms to return (default 100)"),
    },
    async (a) => {
      try {
        return text(await listOrganisms(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "api_version",
    "Return the BioGRID database version currently served by the REST API. Requires BIOGRID_API_KEY.",
    {},
    async () => {
      try {
        return text(await apiVersion())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
