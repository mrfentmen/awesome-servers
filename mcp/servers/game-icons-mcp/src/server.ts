import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  GameIconsClient,
  GameIconsError,
  buildAttribution,
  downloadPng,
  downloadSvg,
  getIcon,
  listCategories,
  searchIcons,
} from "./api.js";

const VERSION = "1.0.0";

const iconSchema = z
  .string()
  .trim()
  .min(1)
  .max(150)
  .describe('Icon reference: "author/slug" (for example "andymeneely/police-badge") or a unique slug.');

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof GameIconsError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new GameIconsClient()) {
  const server = new McpServer({ name: "game-icons-mcp", version: VERSION });

  server.tool(
    "search_icons",
    "Search Game-icons.net icons by name words and optional author. Returns author/slug references and sizes.",
    {
      query: z
        .string()
        .trim()
        .max(100)
        .optional()
        .describe("Icon name words, for example shield or police badge."),
      author: z
        .string()
        .trim()
        .max(100)
        .optional()
        .describe("Author filter, for example lorc. Use list_categories to see authors."),
      limit: z.number().int().min(1).max(50).optional().describe("Maximum icons to return, 1 to 50. Default 20."),
      offset: z.number().int().min(0).optional().describe("Result offset. Default 0."),
    },
    async ({ query, author, limit, offset }) => {
      try {
        return textResult(await searchIcons(client, { query, author, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_icon",
    "Get icon URLs, source link, author, licence, credit line, and file size.",
    { icon: iconSchema },
    async ({ icon }) => {
      try {
        return textResult(await getIcon(client, icon));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "download_svg",
    "Download an icon SVG from Game-icons.net as text, with author credit and licence.",
    { icon: iconSchema },
    async ({ icon }) => {
      try {
        return textResult(await downloadSvg(client, icon));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "download_png",
    "Download an icon PNG from Game-icons.net as an image, with author credit and licence.",
    { icon: iconSchema },
    async ({ icon }) => {
      try {
        const result = await downloadPng(client, icon);
        return {
          content: [
            { type: "text" as const, text: result.text },
            { type: "image" as const, data: result.base64, mimeType: "image/png" },
          ],
        };
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_categories",
    "List Game-icons.net tag categories and icon authors with icon counts.",
    {},
    async () => {
      try {
        return textResult(await listCategories(client));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "build_attribution",
    "Build grouped CC BY credit text for one or more Game-icons.net icons.",
    {
      icons: z
        .array(iconSchema)
        .min(1)
        .max(50)
        .describe('Icon references, for example ["andymeneely/police-badge", "lorc/angel-wings"].'),
    },
    async ({ icons }) => {
      try {
        return textResult(await buildAttribution(client, icons));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
