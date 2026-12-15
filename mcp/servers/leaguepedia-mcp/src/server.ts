import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  LeaguepediaClient,
  LeaguepediaError,
  getMatches,
  getPlayer,
  getScoreboard,
  getTeam,
  getTournaments,
  listTables,
  queryTable,
} from "./api.js";

const VERSION = "1.0.0";

const nameSchema = (label: string) => z.string().trim().min(1).max(120).describe(label);
const limitSchema = (fallback: number, maximum: number) =>
  z.number().int().min(1).max(maximum).optional().describe(`Maximum rows to return, 1 to ${maximum}. Default ${fallback}.`);
const offsetSchema = z.number().int().min(0).optional().describe("Row offset for paging. Default 0.");
const dateSchema = (label: string) => z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe(`${label} in YYYY-MM-DD format.`);

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof LeaguepediaError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new LeaguepediaClient()) {
  const server = new McpServer({ name: "leaguepedia-mcp", version: VERSION });

  server.tool(
    "list_tables",
    "List Leaguepedia Cargo tables (the data tables you can query), with an optional name filter.",
    {
      filter: z.string().trim().max(60).optional().describe("Optional case-insensitive text to match in table names."),
      limit: limitSchema(100, 500),
    },
    async ({ filter, limit }) => {
      try {
        return textResult(await listTables(client, { filter, limit }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "query_table",
    "Run a simple read-only Leaguepedia Cargo query on one table: choose fields, an optional where filter, and ordering.",
    {
      table: z.string().trim().min(1).max(80).describe('Cargo table name, for example "Teams" or "Tournaments". Use list_tables to find tables.'),
      fields: z.string().trim().min(1).max(400).describe('Comma-separated field names, for example "Name,Region".'),
      where: z.string().trim().max(500).optional().describe('Optional simple filter, for example \'Region="Korea"\'. No semicolons or comments.'),
      orderBy: z.string().trim().max(200).optional().describe('Optional ordering, for example "DateStart DESC".'),
      limit: limitSchema(50, 500),
      offset: offsetSchema,
    },
    async ({ table, fields, where, orderBy, limit, offset }) => {
      try {
        return textResult(await queryTable(client, { table, fields, where, orderBy, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_tournaments",
    "Find League of Legends esports tournaments by name, league, region, or year, newest start date first.",
    {
      name: nameSchema("Optional tournament name text to match.").optional(),
      league: nameSchema('Optional league name text to match, for example "LEC".').optional(),
      region: nameSchema('Optional region text to match, for example "Korea".').optional(),
      year: z.number().int().min(2009).max(2100).optional().describe("Optional tournament year, for example 2026."),
      limit: limitSchema(20, 100),
      offset: offsetSchema,
    },
    async ({ name, league, region, year, limit, offset }) => {
      try {
        return textResult(await getTournaments(client, { name, league, region, year, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_matches",
    "Find Leaguepedia match schedule entries by team, tournament, or date range, newest match time first.",
    {
      team: nameSchema("Optional team name text to match in either team slot.").optional(),
      tournament: nameSchema("Optional tournament overview page text to match.").optional(),
      start: dateSchema("Optional earliest match date"),
      end: dateSchema("Optional latest match date"),
      limit: limitSchema(20, 100),
      offset: offsetSchema,
    },
    async ({ team, tournament, start, end, limit, offset }) => {
      try {
        return textResult(await getMatches(client, { team, tournament, start, end, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_team",
    "Get a team profile (region, location, status, page link) and its current player roster.",
    {
      name: nameSchema('Team name or part of a team name, for example "T1".'),
      includePlayers: z.boolean().optional().describe("Include the player roster. Default true."),
    },
    async ({ name, includePlayers }) => {
      try {
        return textResult(await getTeam(client, { name, includePlayers }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_player",
    "Get a League of Legends esports player profile: team, role, country, residency, birth date, status, and page link.",
    { name: nameSchema('Player name or part of a player name, for example "Faker".') },
    async ({ name }) => {
      try {
        return textResult(await getPlayer(client, { name }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_scoreboard",
    "Get player scoreboard rows (champion, K/D/A, CS, gold, role, teams, result) filterable by game, match, tournament, player, team, or date range.",
    {
      gameId: nameSchema("Optional exact GameId.").optional(),
      matchId: nameSchema("Optional exact MatchId.").optional(),
      tournament: nameSchema("Optional tournament text to match.").optional(),
      player: nameSchema("Optional player name text to match.").optional(),
      team: nameSchema("Optional team name text to match.").optional(),
      start: dateSchema("Optional earliest game date"),
      end: dateSchema("Optional latest game date"),
      limit: limitSchema(20, 100),
      offset: offsetSchema,
    },
    async ({ gameId, matchId, tournament, player, team, start, end, limit, offset }) => {
      try {
        return textResult(
          await getScoreboard(client, { gameId, matchId, tournament, player, team, start, end, limit, offset }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
