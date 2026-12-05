import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import {
  categories,
  formatSearch,
  formatSections,
  links,
  searchGames,
  sections,
  wikitext,
} from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)
const clip = (value: string, limit: number) =>
  value.length > limit ? `${value.slice(0, limit)}\n…truncated at ${limit} of ${value.length} characters` : value

export function createServer(): McpServer {
  const server = new McpServer({ name: "pcgamingwiki-mcp", version: "1.0.0" })

  server.tool(
    "search_games",
    "Search PCGamingWiki for a game by title, series or keyword.",
    { query: z.string().min(1), limit: z.number().int().min(1).max(25).default(10) },
    async ({ query, limit }) => {
      try {
        return text(formatSearch(query, await searchGames(query, limit)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_sections",
    "List the section outline of a game page: availability, monetization, essential improvements, save game data, configuration, issues and fixes.",
    { title: z.string().min(1) },
    async ({ title }) => {
      try {
        return text(formatSections(title, await sections(title)))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_section",
    "Read one section of a game page as wiki markup, chosen by its index from get_sections.",
    { title: z.string().min(1), index: z.string().min(1) },
    async ({ title, index }) => {
      try {
        const page = await wikitext(title, index)
        return text(clip(page.text, 14000))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_page",
    "Read the full wiki markup of a game page.",
    { title: z.string().min(1), chars: z.number().int().min(1000).max(40000).default(14000) },
    async ({ title, chars }) => {
      try {
        const page = await wikitext(title)
        return text(clip(page.text, chars))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_links",
    "List the wiki pages a game page links to, which names the series, engine and related titles.",
    { title: z.string().min(1), limit: z.number().int().min(1).max(200).default(50) },
    async ({ title, limit }) => {
      try {
        const list = await links(title, limit)
        return text(list.length ? list.map((item) => `- ${item}`).join("\n") : `No links on ${title}.`)
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_categories",
    "List the categories a game page belongs to: genre, engine, mode and release year.",
    { title: z.string().min(1) },
    async ({ title }) => {
      try {
        const list = await categories(title)
        return text(list.length ? list.map((item) => `- ${item}`).join("\n") : `No categories on ${title}.`)
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
