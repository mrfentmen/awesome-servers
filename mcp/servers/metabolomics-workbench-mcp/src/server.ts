import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getStudy, getStudyAnalysis, getStudyMetabolites, lookupCompound, lookupMetabolite, searchStudies } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: false })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const studyIdSchema = z.string().min(7).max(8).describe("Metabolomics Workbench study ID, e.g. ST000001")

export function createServer(): McpServer {
  const server = new McpServer({ name: "metabolomics-workbench-mcp", version: "1.0.0" })

  server.tool(
    "search_studies",
    "Search Metabolomics Workbench studies by keyword in the study title. Returns study IDs with species, analysis type, sample count and release date.",
    {
      keyword: z.string().min(1).max(100).describe("Word or phrase in the study title, e.g. covid, breast cancer"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum studies to show (default 10)"),
    },
    async (a) => {
      try {
        return text(await searchStudies(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_study",
    "Summary of one Metabolomics Workbench study: title, species, institute, analysis type, sample count, dates, license and URL.",
    { study_id: studyIdSchema },
    async (a) => {
      try {
        return text(await getStudy(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_study_analysis",
    "Analysis records for a study: instruments, chromatography, MS type, ion mode, units and other method fields.",
    { study_id: studyIdSchema },
    async (a) => {
      try {
        return text(await getStudyAnalysis(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_study_metabolites",
    "Metabolites listed for a study: study metabolite name, standardized RefMet name and RefMet ID.",
    {
      study_id: studyIdSchema,
      limit: z.number().int().min(1).max(200).optional().describe("Maximum metabolite rows to show (default 50)"),
    },
    async (a) => {
      try {
        return text(await getStudyMetabolites(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "lookup_metabolite",
    "Match a metabolite name against RefMet (standardized metabolomics names). Returns RefMet name, formula, exact mass, taxonomy classes and RefMet ID.",
    { name: z.string().min(1).max(100).describe("Metabolite name, e.g. glucose, citric acid") },
    async (a) => {
      try {
        return text(await lookupMetabolite(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "lookup_compound",
    "Look up a compound in the Metabolomics Workbench database by formula, regno, InChIKey, LM ID, PubChem CID, HMDB, KEGG, SMILES or abbreviation.",
    {
      identifier_type: z
        .string()
        .min(2)
        .max(20)
        .describe("One of: formula, regno, inchi_key, lm_id, pubchem_cid, hmdb_id, kegg_id, smiles, abbrev"),
      value: z.string().min(1).max(200).describe("Identifier value, e.g. C6H12O6, 1001, BSYNRYMUTXBXSQ-UHFFFAOYSA-N"),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum compounds to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await lookupCompound(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
