import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { checkTicket, drawHistory, latestDraw, listGames } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const gameSchema = z
  .enum(["powerball", "mega-millions", "uk-lotto", "euromillions", "thunderball", "set-for-life"])
  .describe("Game id from list_games")

export function createServer(): McpServer {
  const server = new McpServer({ name: "lottery-mcp", version: "1.0.0" })

  server.tool(
    "list_games",
    "List the lottery games covered: Powerball, Mega Millions, UK Lotto, EuroMillions, Thunderball and Set for Life, with how many numbers each needs.",
    {},
    async () => {
      try {
        return text(listGames())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "latest_draw",
    "Get the latest draw for one lottery game: date, draw number, winning numbers, special ball(s) and multiplier.",
    { game: gameSchema },
    async (a) => {
      try {
        return text(await latestDraw(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "draw_history",
    "Get recent draws for one lottery game, newest first. US games go back years; UK games cover the last 50–100 draws.",
    {
      game: gameSchema,
      limit: z.number().int().min(1).max(50).optional().describe("Number of draws to return (default 10)"),
      before_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().describe("Only draws before this date"),
    },
    async (a) => {
      try {
        return text(await drawHistory(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "check_ticket",
    "Check lottery numbers against the latest draw or a draw on a given date. Give the main numbers first, then the special ball(s).",
    {
      game: gameSchema,
      numbers: z.array(z.number().int().min(1).max(99)).min(2).max(15).describe("Your numbers: main numbers first, then the special ball(s)"),
      draw_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().describe("Optional draw date YYYY-MM-DD; defaults to the latest draw"),
    },
    async (a) => {
      try {
        return text(await checkTicket(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
