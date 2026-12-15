import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  AwacyClient,
  AwacyError,
  compareGames,
  datasetInfo,
  getStatus,
  listByAnticheat,
  listLinuxNative,
  searchGames,
} from "./api.js";

const VERSION = "1.0.0";

const statusSchema = z
  .enum(["Supported", "Running", "Broken", "Denied", "Planned"])
  .optional()
  .describe("Optional compatibility status filter.");
const limitSchema = (fallback: number) =>
  z.number().int().min(1).max(500).optional().describe(`Maximum games to return, 1 to 500. Default ${fallback}.`);
const offsetSchema = z.number().int().min(0).optional().describe("Result offset for paging. Default 0.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof AwacyError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new AwacyClient()) {
  const server = new McpServer({ name: "awacy-mcp", version: VERSION });

  server.tool(
    "search_games",
    "Search Are We Anti-Cheat Yet games by name, compatibility status, anti-cheat, or Linux native flag.",
    {
      query: z.string().trim().max(100).optional().describe("Optional game name or slug text to match."),
      status: statusSchema,
      anticheat: z.string().trim().max(100).optional().describe("Optional anti-cheat name text to match."),
      native: z.boolean().optional().describe("Optional Linux native filter: true for native games, false for non-native."),
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ query, status, anticheat, native, limit, offset }) => {
      try {
        return textResult(await searchGames(client, { query, status, anticheat, native, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_status",
    "Get one game's Linux/Steam Deck status from Are We Anti-Cheat Yet: status, anti-cheat, notes, updates, links.",
    { game: z.string().trim().min(1).max(100).describe('Game name or slug, for example "Valorant" or "halo-the-master-chief-collection".') },
    async ({ game }) => {
      try {
        return textResult(await getStatus(client, { game }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_by_anticheat",
    "List games that use a given anti-cheat, with optional status filter and paging.",
    {
      anticheat: z.string().trim().min(1).max(100).describe('Anti-cheat name or part of it, for example "Easy Anti-Cheat" or "Vanguard".'),
      status: statusSchema,
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ anticheat, status, limit, offset }) => {
      try {
        return textResult(await listByAnticheat(client, { anticheat, status, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_linux_native",
    "List games that are Linux native according to Are We Anti-Cheat Yet, with optional status or anti-cheat filter.",
    {
      status: statusSchema,
      anticheat: z.string().trim().max(100).optional().describe("Optional anti-cheat name text to match."),
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ status, anticheat, limit, offset }) => {
      try {
        return textResult(await listLinuxNative(client, { status, anticheat, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "compare_games",
    "Compare 2 to 5 games side by side: compatibility status, Linux native flag, anti-cheat, and last change date.",
    {
      games: z
        .array(z.string().trim().min(1).max(100))
        .min(2)
        .max(5)
        .describe('2 to 5 game names or slugs, for example ["Valorant", "Apex Legends"].'),
    },
    async ({ games }) => {
      try {
        return textResult(await compareGames(client, { games }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "dataset_info",
    "Report the Are We Anti-Cheat Yet dataset summary: game count, status counts, Linux native count, anti-cheats, source.",
    {},
    async () => {
      try {
        return textResult(await datasetInfo(client));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
