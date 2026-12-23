import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getEbook, latestReleases, searchEbooks } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "standard-ebooks-mcp", version: "1.0.0" })

  server.tool(
    "latest_releases",
    "Newest free ebooks released by Standard Ebooks: title, author, release date and book URL.",
    { limit: z.number().int().min(1).max(50).default(20).describe("Maximum releases to return (default 20)") },
    async (a) => {
      try {
        return text(await latestReleases(a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_ebooks",
    "Search the Standard Ebooks library by title or author. Returns title, author and ebook URL for each match.",
    {
      query: z.string().min(1).max(100).describe("Search text, e.g. verne, sherlock or pride"),
      limit: z.number().int().min(1).max(50).default(20).describe("Maximum matches to return (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchEbooks(a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_ebook",
    "Details for one Standard Ebooks book: title, authors, subjects, description, page URL and download links (EPUB, advanced EPUB, KEPUB, AZW3).",
    {
      path: z.string().min(8).max(300).describe("Ebook path like /ebooks/jules-verne/robur-the-conqueror or a full standardebooks.org ebook URL"),
    },
    async (a) => {
      try {
        return text(await getEbook(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
