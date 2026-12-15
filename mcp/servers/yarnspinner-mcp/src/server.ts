import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { YarnClient, YarnError, listNodes } from "./yarn.js";

const VERSION = "1.0.0";
const client = new YarnClient();

const filesSchema = z
  .array(z.string().trim().min(1).max(4096))
  .min(1)
  .max(50)
  .describe("One or more .yarn script file paths.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof YarnError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "yarnspinner-mcp", version: VERSION });

  server.tool(
    "compile_yarn",
    "Compile .yarn scripts to a .yarnc program, strings CSV, and metadata CSV with ysc. Refuses to replace existing outputs unless overwrite is true.",
    {
      files: filesSchema,
      outputDirectory: z.string().trim().min(1).max(4096).optional().describe("Directory for output files. Default is the first script's folder."),
      outputName: z.string().trim().min(1).max(80).optional().describe('Base output name. Default is the script name, or "Output" for several files.'),
      overwrite: z.boolean().optional().describe("Allow replacing existing output files. Default false."),
    },
    async ({ files, outputDirectory, outputName, overwrite }) => {
      try {
        return textResult(await client.compileYarn(files, outputDirectory, outputName, overwrite ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "run_yarn",
    "Run Yarn scripts non-interactively with ysc run. Uses --auto-advance by default and sends inputs as prompt lines.",
    {
      files: filesSchema,
      startNode: z.string().trim().min(1).max(100).optional().describe('Node to start from. Default "Start".'),
      inputs: z
        .array(z.string().max(200))
        .max(50)
        .optional()
        .describe('Lines to type at prompts in order. An empty string presses Enter. Default is no input.'),
      autoAdvance: z.boolean().optional().describe("Pass --auto-advance so normal lines advance without Enter. Default true."),
      timeoutMs: z.number().int().min(100).max(600000).optional().describe("Process timeout in milliseconds. Default 30000."),
    },
    async ({ files, startNode, inputs, autoAdvance, timeoutMs }) => {
      try {
        return textResult(
          await client.runYarn(files, {
            ...(startNode !== undefined ? { startNode } : {}),
            ...(inputs !== undefined ? { inputs } : {}),
            ...(autoAdvance !== undefined ? { autoAdvance } : {}),
            ...(timeoutMs !== undefined ? { timeoutMs } : {}),
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "validate_project",
    "Compile .yarn scripts into a temporary folder to check for errors and warnings without leaving output behind.",
    {
      files: filesSchema,
    },
    async ({ files }) => {
      try {
        return textResult(await client.validateProject(files));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_nodes",
    "List Yarn nodes from .yarn files without ysc: node title, file, line number, tags, and body line count.",
    {
      files: filesSchema,
    },
    async ({ files }) => {
      try {
        return textResult(await listNodes(files));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "extract_lines",
    "Extract dialogue lines from .yarn scripts into a CSV file for recording or localisation with ysc extract.",
    {
      files: filesSchema,
      outputPath: z.string().trim().min(1).max(4096).describe("Path for the output CSV file."),
      columns: z
        .array(z.string().trim().min(1).max(30))
        .min(1)
        .max(12)
        .optional()
        .describe('Column names to include, for example ["character", "text", "id"]. Must include "text" and "id" when set. Default is ysc default order.'),
      defaultName: z.string().trim().min(1).max(100).optional().describe("Name to use for lines without a character."),
      overwrite: z.boolean().optional().describe("Allow replacing an existing output file. Default false."),
    },
    async ({ files, outputPath, columns, defaultName, overwrite }) => {
      try {
        return textResult(
          await client.extractLines(files, outputPath, {
            ...(columns !== undefined ? { columns } : {}),
            ...(defaultName !== undefined ? { defaultName } : {}),
            ...(overwrite !== undefined ? { overwrite } : {}),
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
