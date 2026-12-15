import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DOC_TOPICS, LoveClient, LoveError, readDocs } from "./love.js";

const VERSION = "1.0.0";
const client = new LoveClient();

const pathSchema = (label: string) => z.string().trim().min(1).max(4096).describe(label);

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof LoveError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "love2d-mcp", version: VERSION });

  server.tool(
    "run_game",
    "Run an unarchived LÖVE project folder or a .love file with love <path> [args]. Captures output and stops the process after timeoutMs.",
    {
      gamePath: pathSchema("Path to the project folder or .love file."),
      args: z.array(z.string().max(200)).max(20).optional().describe("Extra arguments passed to the game after the path."),
      timeoutMs: z.number().int().min(100).max(60000).optional().describe("How long to let the game run in milliseconds. Default 10000."),
    },
    async ({ gamePath, args, timeoutMs }) => {
      try {
        return textResult(await client.runGame(gamePath, args ?? [], timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "package_love",
    "Pack a LÖVE project folder into a .love ZIP archive with main.lua at its root. Refuses to replace an existing file unless overwrite is true.",
    {
      projectDir: pathSchema("Path to the project folder that contains main.lua."),
      outputPath: pathSchema("Path for the .love file. Default is the project folder path with .love added.").optional(),
      overwrite: z.boolean().optional().describe("Allow replacing an existing output file. Default false."),
    },
    async ({ projectDir, outputPath, overwrite }) => {
      try {
        return textResult(await client.packageLove(projectDir, outputPath, overwrite ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "inspect_project",
    "Inspect a LÖVE project folder or .love archive without running love: main.lua, file counts, sizes, top-level entries, and conf.lua settings.",
    {
      projectPath: pathSchema("Path to the project folder or .love file."),
    },
    async ({ projectPath }) => {
      try {
        return textResult(await client.inspectProject(projectPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "validate_project",
    "Check a LÖVE project folder or .love archive: main.lua is present and readable text, conf.lua has love.conf, and Lua files are not binary.",
    {
      projectPath: pathSchema("Path to the project folder or .love file."),
    },
    async ({ projectPath }) => {
      try {
        return textResult(await client.validateProject(projectPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "read_docs",
    "Read a short offline LÖVE reference topic: callbacks, graphics, input, audio, filesystem, timer, physics, conf, or packaging.",
    {
      topic: z.enum(DOC_TOPICS).describe("Reference topic to read."),
    },
    async ({ topic }) => {
      try {
        return textResult(await readDocs(topic));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
