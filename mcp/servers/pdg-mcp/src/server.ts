import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getInfo, getListing, getSummary, searchParticles } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const pdgidSchema = z.string().min(4).max(40).describe("PDG ID, e.g. S126M (Higgs mass), S008 (pi+-), S008.1 (pi+ -> mu+ nu_mu)")
const editionSchema = z.string().max(4).optional().describe("PDG edition year, e.g. 2024; omit for the latest edition")

export function createServer(): McpServer {
  const server = new McpServer({ name: "pdg-mcp", version: "1.0.0" })

  server.tool(
    "get_info",
    "Particle Data Group API information: current edition, data release date, citation and license.",
    {},
    async () => {
      try {
        return text(await getInfo())
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "search_particles",
    "Search a curated index of common particles (leptons, quarks' mesons and baryons, W, Z, Higgs) and return their PDG IDs. Use get_summary with a PDG ID for values.",
    { query: z.string().min(1).max(50).describe("Particle name or symbol substring, e.g. pi, kaon, K, B, mu, tau, Higgs, proton") },
    async (a) => {
      try {
        return text(await searchParticles(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_summary",
    "PDG summary for a PDG ID: best value, error, unit, scale factor and type (OUR AVERAGE / OUR FIT / OUR EVALUATION). For a particle ID it lists properties and branching fractions.",
    { pdgid: pdgidSchema, edition: editionSchema },
    async (a) => {
      try {
        return text(await getSummary(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_listing",
    "PDG measurement listings for a PDG ID: each measurement with reference, year, technique, value, error, unit and whether it was used in the average or fit.",
    {
      pdgid: pdgidSchema,
      edition: editionSchema,
      limit: z.number().int().min(1).max(50).optional().describe("Maximum measurements to show (default 8)"),
    },
    async (a) => {
      try {
        return text(await getListing(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
