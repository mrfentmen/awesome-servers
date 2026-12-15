import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ScummvmClient, ScummvmError } from "./scummvm.js";

const VERSION = "1.0.0";
const client = new ScummvmClient();

const pathSchema = (label: string) => z.string().trim().min(1).max(4096).describe(label);

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof ScummvmError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "scummvm-mcp", version: VERSION });

  server.tool(
    "get_version",
    "Show the installed ScummVM version with scummvm --version.",
    {},
    async () => {
      try {
        return textResult(await client.getVersion());
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "detect_games",
    "List games that ScummVM detects in a folder with scummvm --path=<dir> --detect. Does not add them to the config.",
    {
      path: pathSchema("Folder that holds the game files."),
      gameId: z.string().trim().min(1).max(64).optional().describe("Optional game ID to check for, passed as --game=<id>."),
    },
    async ({ path, gameId }) => {
      try {
        return textResult(await client.detectGames(path, gameId));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "launch_game",
    "Start a game in the background with scummvm. Uses --auto-detect or a game ID, with optional --path and --config. Returns the process ID.",
    {
      path: pathSchema("Optional folder that holds the game files, passed as --path=<dir>.").optional(),
      gameId: z.string().trim().min(1).max(64).optional().describe("Game ID to start, for example monkey. Do not combine with autoDetect."),
      autoDetect: z.boolean().optional().describe("Start the first game found in path with --auto-detect. Default false."),
      configPath: pathSchema("Optional ScummVM config file, passed as --config=<file>.").optional(),
    },
    async ({ path, gameId, autoDetect, configPath }) => {
      try {
        return textResult(
          await client.launchGame({
            ...(path !== undefined ? { path } : {}),
            ...(gameId !== undefined ? { gameId } : {}),
            ...(autoDetect !== undefined ? { autoDetect } : {}),
            ...(configPath !== undefined ? { configPath } : {}),
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_audio_devices",
    "List available audio devices with scummvm --list-audio-devices.",
    {},
    async () => {
      try {
        return textResult(await client.listAudioDevices());
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "read_config",
    "Read a ScummVM ini config file and show its sections and key=value settings.",
    {
      configPath: pathSchema("Path to the ScummVM config file, for example scummvm.ini."),
    },
    async ({ configPath }) => {
      try {
        return textResult(await client.readConfig(configPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "set_config",
    "Set key=value settings in one section of a ScummVM ini config file. Makes a timestamped backup, checks the result, then writes the file.",
    {
      configPath: pathSchema("Path to the ScummVM config file, for example scummvm.ini."),
      section: z.string().trim().min(1).max(64).describe('Section name without brackets, for example "scummvm" or a game ID.'),
      settings: z.record(z.string(), z.string()).describe("Settings to set as key and value pairs, for example {\"fullscreen\": \"true\"}."),
    },
    async ({ configPath, section, settings }) => {
      try {
        return textResult(await client.setConfig(configPath, section, settings));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
