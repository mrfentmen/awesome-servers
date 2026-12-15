import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { LANGUAGES, NATIVE_TARGETS, TicClient, TicError } from "./tic80.js";

const VERSION = "1.0.0";
const client = new TicClient();

const cartPathSchema = z.string().trim().min(1).max(4096).describe("Path to the TIC-80 cartridge file.");
const outputPathSchema = z.string().trim().min(1).max(4096).describe("Path for the output file.");
const overwriteSchema = z.boolean().optional().describe("Allow replacing an existing output file. Default false.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof TicError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "tic80-mcp", version: VERSION });

  server.tool(
    "new_cart",
    "Create a new TIC-80 cartridge from the selected language demo, with TIC-80 console commands new and save. Refuses to replace an existing file unless overwrite is true.",
    {
      outputPath: z.string().trim().min(1).max(4096).describe("Path for the new cartridge. Must end with .tic or .png."),
      language: z.enum(LANGUAGES).optional().describe("Cartridge language. Default is the TIC-80 default language."),
      overwrite: overwriteSchema,
    },
    async ({ outputPath, language, overwrite }) => {
      try {
        return textResult(await client.newCart(outputPath, language, overwrite ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "run_cart",
    "Run a TIC-80 cartridge in console-only mode (--cli) for a limited time and return its output. Stops the process after timeoutMs.",
    {
      cartPath: cartPathSchema,
      timeoutMs: z.number().int().min(100).max(60000).optional().describe("How long to let the cart run in milliseconds. Default 5000."),
    },
    async ({ cartPath, timeoutMs }) => {
      try {
        return textResult(await client.runCart(cartPath, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "export_html",
    "Export a TIC-80 cartridge for the web with console commands load and export html. Refuses to replace an existing file unless overwrite is true.",
    {
      cartPath: cartPathSchema,
      outputPath: outputPathSchema,
      overwrite: overwriteSchema,
    },
    async ({ cartPath, outputPath, overwrite }) => {
      try {
        return textResult(await client.exportHtml(cartPath, outputPath, overwrite ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "export_native",
    "Export a TIC-80 cartridge as a native build with console commands load and export <target>. Refuses to replace an existing file unless overwrite is true.",
    {
      cartPath: cartPathSchema,
      outputPath: outputPathSchema,
      target: z.enum(NATIVE_TARGETS).optional().describe("Native export target. Default binary."),
      overwrite: overwriteSchema,
    },
    async ({ cartPath, outputPath, target, overwrite }) => {
      try {
        return textResult(await client.exportNative(cartPath, outputPath, target, overwrite ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "export_sprites",
    "Export sprites from a TIC-80 cartridge as an image with console commands load and export sprites. Refuses to replace an existing file unless overwrite is true.",
    {
      cartPath: cartPathSchema,
      outputPath: outputPathSchema,
      bank: z.number().int().min(0).max(7).optional().describe("Sprite bank from 0 to 7."),
      vbank: z.number().int().min(0).max(1).optional().describe("VRAM bank: 0 or 1."),
      overwrite: overwriteSchema,
    },
    async ({ cartPath, outputPath, bank, vbank, overwrite }) => {
      try {
        return textResult(
          await client.exportSprites(cartPath, outputPath, {
            ...(bank !== undefined ? { bank } : {}),
            ...(vbank !== undefined ? { vbank } : {}),
            ...(overwrite !== undefined ? { overwrite } : {}),
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "export_sound",
    "Export a sound effect or music track from a TIC-80 cartridge as a WAV file. Refuses to replace an existing file unless overwrite is true.",
    {
      cartPath: cartPathSchema,
      outputPath: outputPathSchema,
      kind: z.enum(["sfx", "music"]).optional().describe('Export "sfx" or "music". Default "sfx".'),
      id: z.number().int().min(0).max(63).optional().describe("Sound or track index. 0 to 63 for sfx, 0 to 7 for music. Default 0."),
      overwrite: overwriteSchema,
    },
    async ({ cartPath, outputPath, kind, id, overwrite }) => {
      try {
        return textResult(
          await client.exportSound(cartPath, outputPath, {
            ...(kind !== undefined ? { kind } : {}),
            ...(id !== undefined ? { id } : {}),
            ...(overwrite !== undefined ? { overwrite } : {}),
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "inspect_cart",
    "Inspect a TIC-80 cartridge file without running TIC-80: kind, size, SHA-256, and for text carts the language, line and word counts, and whether a TIC function exists.",
    {
      cartPath: cartPathSchema,
    },
    async ({ cartPath }) => {
      try {
        return textResult(await client.inspectCart(cartPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
