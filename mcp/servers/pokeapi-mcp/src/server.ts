import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { ability, move, pokemon } from "./api.js"

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] })
const failed = (error: unknown) => text(`Error: ${error instanceof Error ? error.message : String(error)}`)

export function createServer(): McpServer {
  const server = new McpServer({ name: "pokeapi-mcp", version: "1.0.0" })

  server.tool(
    "get_pokemon",
    "Pokémon data: types, abilities, base stats and sprite.",
    { name: z.string().describe("Pokémon name or national dex id, like pikachu or 25") },
    async ({ name }) => {
      try {
        return text(await pokemon(name))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_move",
    "Pokémon move data: type, power, accuracy and effect.",
    { name: z.string().describe("Move name, like thunderbolt") },
    async ({ name }) => {
      try {
        return text(await move(name))
      } catch (error) {
        return failed(error)
      }
    },
  )

  server.tool(
    "get_ability",
    "Pokémon ability data: generation and effect.",
    { name: z.string().describe("Ability name, like static") },
    async ({ name }) => {
      try {
        return text(await ability(name))
      } catch (error) {
        return failed(error)
      }
    },
  )

  return server
}
