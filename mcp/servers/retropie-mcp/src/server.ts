import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  DEFAULT_CONFIG_DIR,
  DEFAULT_ES_SYSTEMS_PATH,
  RetropieError,
  backupConfig,
  getEmulatorConfig,
  listSystems,
  readGamelist,
  searchGamelist,
  updateEmulatorConfig,
  updateGamelist,
} from "./retropie.js";

const VERSION = "1.0.0";

const pathSchema = (label: string) => z.string().trim().min(1).max(4096).describe(label);
const limitSchema = (fallback: number) =>
  z.number().int().min(1).max(500).optional().describe(`Maximum games to return, 1 to 500. Default ${fallback}.`);
const offsetSchema = z.number().int().min(0).optional().describe("Game offset for paging. Default 0.");

const gamelistFieldsSchema = z
  .object({
    name: z.string().max(500).optional(),
    desc: z.string().max(2000).optional(),
    rating: z.string().max(20).optional(),
    releasedate: z.string().max(500).optional(),
    developer: z.string().max(500).optional(),
    publisher: z.string().max(500).optional(),
    genre: z.string().max(500).optional(),
    players: z.string().max(500).optional(),
    image: z.string().max(500).optional(),
    thumbnail: z.string().max(500).optional(),
    marquee: z.string().max(500).optional(),
    video: z.string().max(500).optional(),
    favorite: z.string().max(10).optional(),
    playcount: z.string().max(20).optional(),
    lastplayed: z.string().max(500).optional(),
    hidden: z.string().max(10).optional(),
  })
  .strict()
  .describe("Fields to set on the game entry. Only send the fields you want to change.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof RetropieError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "retropie-mcp", version: VERSION });

  server.tool(
    "list_systems",
    "List systems from a RetroPie EmulationStation es_systems.cfg file: name, full name, ROM path, extensions, command, platform, theme.",
    {
      esSystemsPath: pathSchema(
        `Path to es_systems.cfg. Default ${DEFAULT_ES_SYSTEMS_PATH}.`,
      ).optional(),
    },
    async ({ esSystemsPath }) => {
      try {
        return textResult(await listSystems(esSystemsPath ?? DEFAULT_ES_SYSTEMS_PATH));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "read_gamelist",
    "Read a RetroPie EmulationStation gamelist.xml file and show its games with metadata, with paging.",
    {
      gamelistPath: pathSchema("Path to gamelist.xml."),
      limit: limitSchema(100),
      offset: offsetSchema,
    },
    async ({ gamelistPath, limit, offset }) => {
      try {
        return textResult(await readGamelist(gamelistPath, limit, offset));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "search_gamelist",
    "Search games in a gamelist.xml file by name or path text, with paging.",
    {
      gamelistPath: pathSchema("Path to gamelist.xml."),
      query: z.string().trim().min(1).max(100).describe("Text to find in game names or paths."),
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ gamelistPath, query, limit, offset }) => {
      try {
        return textResult(await searchGamelist(gamelistPath, query, limit, offset));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "update_gamelist",
    "Update metadata fields for one game in gamelist.xml. Makes a backup, validates XML, then writes the file.",
    {
      gamelistPath: pathSchema("Path to gamelist.xml."),
      gamePath: pathSchema("The game's <path> value as written in the gamelist, for example ./smb.zip."),
      fields: gamelistFieldsSchema,
    },
    async ({ gamelistPath, gamePath, fields }) => {
      try {
        return textResult(await updateGamelist(gamelistPath, gamePath, fields));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_emulator_config",
    "Read a system's RetroArch config override file and compare it with the shared base config. Optionally show the es_systems.cfg launch command.",
    {
      system: z.string().trim().min(1).max(64).describe('RetroPie system name, for example "nes".'),
      configDir: pathSchema(`Path to the RetroPie configs directory. Default ${DEFAULT_CONFIG_DIR}.`).optional(),
      esSystemsPath: pathSchema("Optional path to es_systems.cfg to include the launch command and ROM path.").optional(),
    },
    async ({ system, configDir, esSystemsPath }) => {
      try {
        return textResult(
          await getEmulatorConfig(system, configDir ?? DEFAULT_CONFIG_DIR, esSystemsPath),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "update_emulator_config",
    "Set key=value settings in a system's RetroArch override file. Makes a backup of an existing file, then writes the file.",
    {
      system: z.string().trim().min(1).max(64).describe('RetroPie system name, for example "nes".'),
      settings: z
        .record(z.string(), z.string())
        .describe('Settings to set as key and value pairs, for example {"video_smooth": "true"}. Keys use lower-case letters, numbers, or underscores.'),
      configDir: pathSchema(`Path to the RetroPie configs directory. Default ${DEFAULT_CONFIG_DIR}.`).optional(),
    },
    async ({ system, settings, configDir }) => {
      try {
        return textResult(
          await updateEmulatorConfig(system, settings, configDir ?? DEFAULT_CONFIG_DIR),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "backup_config",
    "Copy a RetroPie config file (gamelist.xml, es_systems.cfg, retroarch.cfg) to a timestamped backup file.",
    {
      path: pathSchema("Path to the config file to back up."),
      backupDir: pathSchema("Optional directory for the backup file. Default is next to the source file.").optional(),
    },
    async ({ path, backupDir }) => {
      try {
        return textResult(await backupConfig(path, backupDir));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
