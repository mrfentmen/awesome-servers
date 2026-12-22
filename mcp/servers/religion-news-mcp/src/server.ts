import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getArticle, latestNews, newsByCategory, newsTopics, searchNews, vaticanNews } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "religion-news-mcp", version: "1.0.0" })

  server.tool(
    "latest_news",
    "Latest Religion News Service articles: title, date, author, category tags, summary and link.",
    {
      limit: z.number().int().min(1).max(20).default(10).describe("How many articles to show (1-20)"),
    },
    async (a) => {
      try {
        return text(await latestNews(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_news",
    "Search Religion News Service articles by keyword (uses the RNS RSS search feed).",
    {
      query: z.string().min(2).max(100).describe("Keyword or phrase, e.g. 'pope' or 'religious freedom'"),
      limit: z.number().int().min(1).max(20).default(10).describe("Maximum results to show"),
    },
    async (a) => {
      try {
        return text(await searchNews(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "news_by_category",
    "Filter the latest Religion News Service articles by a category tag, e.g. politics, islam, christianity, judaism.",
    {
      category: z.string().min(2).max(40).describe("Category tag as RNS writes it, e.g. 'politics'"),
      limit: z.number().int().min(1).max(20).default(10).describe("Maximum articles to show"),
    },
    async (a) => {
      try {
        return text(await newsByCategory(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "news_topics",
    "Category tags with counts across the latest Religion News Service feed. Use a tag with news_by_category.",
    {},
    async () => {
      try {
        return text(await newsTopics())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_article",
    "Read the full text of the best-matching Religion News Service article for a query (full text comes from the RSS feed's content:encoded).",
    {
      query: z.string().min(2).max(100).describe("Words from the article title or subject, e.g. 'Pope Leo cardinals'"),
    },
    async (a) => {
      try {
        return text(await getArticle(a.query))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "vatican_news",
    "Latest Vatican News (English) headlines with date, summary and link.",
    {
      limit: z.number().int().min(1).max(20).default(10).describe("How many articles to show (1-20)"),
    },
    async (a) => {
      try {
        return text(await vaticanNews(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
