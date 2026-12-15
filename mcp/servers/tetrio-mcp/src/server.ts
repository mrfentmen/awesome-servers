import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  TetrioClient,
  TetrioError,
  getAchievements,
  getLeaderboard,
  getNews,
  getRecords,
  getUser,
  getUserRecords,
  getUserSummaries,
  searchUsers,
} from "./api.js";

const VERSION = "1.0.0";

const userSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .describe("TETR.IO username (case-insensitive) or user ID.");
const cursorSchema = (name: string) =>
  z
    .string()
    .trim()
    .max(200)
    .optional()
    .describe(`${name} cursor: three numbers separated by colons. Do not use with the other cursor.`);
const limitSchema = (fallback: number) =>
  z.number().int().min(1).max(100).optional().describe(`Maximum entries to return, 1 to 100. Default ${fallback}.`);
const gamemodeSchema = z
  .enum(["40l", "blitz", "zenith", "zenithex", "league", "zen", "achievements"])
  .optional()
  .describe("Optional game mode. Leave out for all summaries.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof TetrioError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new TetrioClient()) {
  const server = new McpServer({ name: "tetrio-mcp", version: VERSION });

  server.tool(
    "get_user",
    "Get a TETR.IO user profile: role, country, XP, games, play time, AR, badges, links, bio, and old names.",
    { user: userSchema },
    async ({ user }) => {
      try {
        return textResult(await getUser(client, user));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_user_summaries",
    "Get all TETR.IO game-mode summaries for a user, or one mode: 40l, blitz, zenith, zenithex, league, zen, achievements.",
    { user: userSchema, gamemode: gamemodeSchema },
    async ({ user, gamemode }) => {
      try {
        return textResult(await getUserSummaries(client, user, { gamemode }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "search_users",
    "Find TETR.IO users by a linked social connection. TETR.IO does not support plain username search.",
    {
      connection: z
        .enum(["discord", "twitch", "twitter", "reddit", "youtube", "steam"])
        .describe("Linked social platform to search."),
      kind: z
        .enum(["id", "username", "display_username"])
        .describe("Connection field to match. display_username works only for twitch and twitter."),
      value: z.string().trim().min(1).max(100).describe("Connection ID, username, or display name."),
    },
    async ({ connection, kind, value }) => {
      try {
        return textResult(await searchUsers(client, { connection, kind, value }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_leaderboard",
    "Get the TETR.IO league, XP, or achievement rating user leaderboard with optional country filter and cursor.",
    {
      board: z.enum(["league", "xp", "ar"]).describe("Leaderboard to read."),
      limit: limitSchema(25),
      country: z.string().trim().max(2).optional().describe("Optional two-letter ISO country code, for example KR."),
      after: cursorSchema("after"),
      before: cursorSchema("before"),
    },
    async ({ board, limit, country, after, before }) => {
      try {
        return textResult(await getLeaderboard(client, { board, limit, country, after, before }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_user_records",
    "List a user's top, recent, or progression records for one game mode.",
    {
      user: userSchema,
      gamemode: z.enum(["40l", "blitz", "zenith", "zenithex", "league"]).describe("Game mode to read."),
      leaderboard: z
        .enum(["top", "recent", "progression"])
        .optional()
        .describe("Personal record list. Default top."),
      limit: limitSchema(10),
      after: cursorSchema("after"),
      before: cursorSchema("before"),
    },
    async ({ user, gamemode, leaderboard, limit, after, before }) => {
      try {
        return textResult(
          await getUserRecords(client, user, { gamemode, leaderboard, limit, after, before }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_records",
    "Get a TETR.IO record leaderboard such as 40l_global, blitz_country_US, or zenith_global@2024w31.",
    {
      leaderboard: z
        .string()
        .trim()
        .min(1)
        .max(120)
        .describe('Leaderboard ID, for example "40l_global" or "blitz_country_US".'),
      limit: limitSchema(25),
      after: cursorSchema("after"),
      before: cursorSchema("before"),
    },
    async ({ leaderboard, limit, after, before }) => {
      try {
        return textResult(await getRecords(client, { leaderboard, limit, after, before }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_news",
    "Get latest TETR.IO news from all streams or one stream (global or user_<id>).",
    {
      stream: z
        .string()
        .trim()
        .max(100)
        .optional()
        .describe('Optional stream: "global" or "user_<id>". Leave out for all streams.'),
      limit: limitSchema(25),
    },
    async ({ stream, limit }) => {
      try {
        return textResult(await getNews(client, { stream, limit }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_achievements",
    "List a TETR.IO user's achievements with values, ranks, positions, progress, and descriptions.",
    {
      user: userSchema,
      limit: z.number().int().min(1).max(100).optional().describe("Maximum achievements to return, 1 to 100. Default 20."),
      offset: z.number().int().min(0).optional().describe("Result offset. Default 0."),
    },
    async ({ user, limit, offset }) => {
      try {
        return textResult(await getAchievements(client, user, { limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
