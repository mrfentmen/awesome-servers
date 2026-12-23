import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getDecayRadiation, getGammas, getGroundState, getLevels } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const nuclideSchema = z
  .string()
  .min(2)
  .max(8)
  .describe("Nuclide as mass number + element symbol, lowercase or mixed: 60ni, 4he, 235u, 60co")

export function createServer(): McpServer {
  const server = new McpServer({ name: "iaea-livechart-mcp", version: "1.0.0" })

  server.tool(
    "get_ground_state",
    "Ground-state properties of a nuclide from IAEA LiveChart: spin-parity, half-life, abundance, decay modes, binding energy, mass excess and Q-values.",
    { nuclide: nuclideSchema },
    async (a) => {
      try {
        return text(await getGroundState(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_levels",
    "Energy levels of a nuclide from IAEA LiveChart: level number, energy (keV), spin-parity, half-life and decay branches.",
    {
      nuclide: nuclideSchema,
      limit: z.number().int().min(1).max(100).optional().describe("Maximum levels to show (default 15)"),
    },
    async (a) => {
      try {
        return text(await getLevels(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_gammas",
    "Gamma transitions of a nuclide from IAEA LiveChart: energy, relative intensity, multipolarity, mixing ratio, start/end levels and conversion coefficient.",
    {
      nuclide: nuclideSchema,
      limit: z.number().int().min(1).max(100).optional().describe("Maximum gamma lines to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await getGammas(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_decay_radiation",
    "Decay radiation lines of a nuclide from IAEA LiveChart: alpha, beta+, beta-, gamma, electron or X-ray lines with energy, intensity and decay branch.",
    {
      nuclide: nuclideSchema,
      rad_types: z
        .string()
        .max(20)
        .optional()
        .describe("Comma-separated types: a (alpha), bp (beta+), bm (beta-), g (gamma), e (electron), x (X-ray). Default g"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum lines to show (default 20)"),
    },
    async (a) => {
      try {
        return text(await getDecayRadiation(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
