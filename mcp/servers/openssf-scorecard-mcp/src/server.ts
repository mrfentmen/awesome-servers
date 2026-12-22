import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { compareRepos, getCheck, getScorecard } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const repoSchema = z
  .string()
  .min(1)
  .max(200)
  .describe("GitHub repository as owner/name or github.com/owner/name, e.g. expressjs/express")

export function createServer(): McpServer {
  const server = new McpServer({ name: "openssf-scorecard-mcp", version: "1.0.0" })

  server.tool(
    "get_scorecard",
    "Get the OpenSSF Scorecard for a GitHub repository: overall score (0-10), grading date, commit and every check with its score and reason.",
    { repo: repoSchema },
    async (a) => {
      try {
        return text(await getScorecard(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_check",
    "Get one OpenSSF Scorecard check for a repository (e.g. Code-Review, Branch-Protection, Maintained): score, reason, details, docs link.",
    {
      repo: repoSchema,
      check: z.string().min(1).max(60).describe("Check name, e.g. Code-Review, Branch-Protection or Maintained"),
    },
    async (a) => {
      try {
        return text(await getCheck(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "compare_repos",
    "Compare OpenSSF Scorecard results for 2 to 5 GitHub repositories, sorted by overall score, with their weakest checks.",
    {
      repos: z.array(z.string().min(1).max(200)).min(2).max(5).describe("Repository names, e.g. [\"expressjs/express\", \"facebook/react\"]"),
    },
    async (a) => {
      try {
        return text(await compareRepos(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
