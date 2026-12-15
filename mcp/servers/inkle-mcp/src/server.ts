import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InkleClient, InkleError, inspectStory } from "./inkle.js";

const VERSION = "1.0.0";
const client = new InkleClient();

const storyPathSchema = z.string().trim().min(1).max(4096).describe("Path to the .ink story file.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof InkleError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "inkle-mcp", version: VERSION });

  server.tool(
    "compile_story",
    "Compile an .ink story to JSON with inklecate. Writes the output file; refuses to replace an existing file unless overwrite is true.",
    {
      storyPath: storyPathSchema,
      outputPath: z.string().trim().min(1).max(4096).optional().describe("Path for the compiled .json file. Default is the story path with .json instead of .ink."),
      overwrite: z.boolean().optional().describe("Allow replacing an existing output file. Default false."),
    },
    async ({ storyPath, outputPath, overwrite }) => {
      try {
        return textResult(await client.compileStory(storyPath, outputPath, overwrite ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "run_story",
    "Play an .ink story non-interactively with inklecate play mode. Sends the inputs list as lines to the story's prompts and returns the transcript.",
    {
      storyPath: storyPathSchema,
      inputs: z
        .array(z.string().max(200))
        .max(50)
        .optional()
        .describe('Lines to type at story prompts in order. A choice number like "1" picks that choice, "q" quits. Default is no input.'),
      timeoutMs: z.number().int().min(100).max(600000).optional().describe("Process timeout in milliseconds. Default 30000."),
    },
    async ({ storyPath, inputs, timeoutMs }) => {
      try {
        return textResult(await client.runStory(storyPath, inputs ?? [], timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "validate_story",
    "Compile an .ink story to a temporary file to check for errors and warnings without leaving output behind.",
    {
      storyPath: storyPathSchema,
    },
    async ({ storyPath }) => {
      try {
        return textResult(await client.validateStory(storyPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "inspect_story",
    "Inspect an .ink source file without inklecate: line and word counts, knots, stitches, includes, variables, lists, constants, and TODO lines.",
    {
      storyPath: storyPathSchema,
    },
    async ({ storyPath }) => {
      try {
        return textResult(await inspectStory(storyPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
