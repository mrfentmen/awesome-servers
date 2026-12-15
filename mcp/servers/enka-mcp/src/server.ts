import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  EnkaClient,
  EnkaError,
  getCharacterBuilds,
  getPlayerInfo,
  getShowcase,
  listCharacters,
  summarizeBuild,
} from "./api.js";

const VERSION = "1.0.0";

const gameSchema = z
  .enum(["genshin", "hsr", "zzz"])
  .default("genshin")
  .describe("Game: genshin (default), hsr, or zzz.");
const uidSchema = z
  .union([z.string(), z.number().int().positive()])
  .describe("Player UID (digits only, for example 618285856).");
const avatarIdSchema = z
  .union([z.string(), z.number().int().positive()])
  .optional()
  .describe("Optional showcase character or agent ID. Defaults to the first character.");

function text(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof EnkaError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new EnkaClient()) {
  const server = new McpServer({ name: "enka-mcp", version: VERSION });

  server.tool(
    "get_player_info",
    "Get public Enka.Network profile info for a UID: nickname, level, signature, achievements, region, linked Enka profile, and cache TTL. Uses the faster info-only endpoint.",
    { uid: uidSchema, game: gameSchema },
    async ({ uid, game }) => {
      try {
        return text(await getPlayerInfo(client, uid, game));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_showcase",
    "Get the player summary and a compact list of showcase characters with levels, gear counts, and weapon status.",
    { uid: uidSchema, game: gameSchema },
    async ({ uid, game }) => {
      try {
        return text(await getShowcase(client, uid, game));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_character_builds",
    "Get compact build details for every showcase character: level, skill levels, weapon/light cone/W-Engine, and artifacts, relics, or drive discs.",
    { uid: uidSchema, game: gameSchema },
    async ({ uid, game }) => {
      try {
        return text(await getCharacterBuilds(client, uid, game));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "summarize_build",
    "Summarize one showcase character build. Picks the first showcase character unless avatar_id is given.",
    { uid: uidSchema, game: gameSchema, avatar_id: avatarIdSchema },
    async ({ uid, game, avatar_id }) => {
      try {
        return text(await summarizeBuild(client, uid, game, avatar_id));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_characters",
    "List IDs and levels of characters in a public showcase.",
    { uid: uidSchema, game: gameSchema },
    async ({ uid, game }) => {
      try {
        return text(await listCharacters(client, uid, game));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
