import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  HangarClient,
  HangarError,
  getDownloadUrl,
  getPlugin,
  getVersion,
  listChannels,
  listVersions,
  searchPlugins,
  type HangarSort,
} from "./api.js";

const VERSION = "1.0.0";

const projectSchema = z
  .string()
  .trim()
  .min(1)
  .max(201)
  .describe('Project slug, numeric ID, or "owner/slug" (for example "WorldEdit" or "EngineHub/WorldEdit").');
const versionSchema = z
  .union([z.string(), z.number().int().positive()])
  .describe('Version name or numeric ID (for example "7.4.7-beta-01").');
const platformSchema = z
  .string()
  .trim()
  .min(2)
  .max(20)
  .describe("Server platform, for example PAPER, VELOCITY, or WATERFALL.");
const optionalPlatformSchema = platformSchema.optional();
const limitSchema = z.number().int().min(1).max(25).optional().describe("Maximum items to return, 1 to 25. Default 10.");
const offsetSchema = z.number().int().min(0).optional().describe("Result offset. Default 0.");
const optionalText = (description: string) => z.string().trim().max(100).optional().describe(description);

const SORT_VALUES: [HangarSort, ...HangarSort[]] = [
  "views",
  "downloads",
  "newest",
  "stars",
  "updated",
  "recent_downloads",
  "recent_views",
  "slug",
];

function text(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof HangarError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new HangarClient()) {
  const server = new McpServer({ name: "hangar-mcp", version: VERSION });

  server.tool(
    "search_plugins",
    "Search public Hangar Minecraft plugins by query, platform, category, or sort order.",
    {
      query: optionalText("Search text, for example plugin name or keyword."),
      platform: optionalPlatformSchema,
      category: optionalText("Category slug, for example admin_tools."),
      sort: z.enum(SORT_VALUES).optional().describe("Sort order."),
      limit: limitSchema,
      offset: offsetSchema,
    },
    async ({ query, platform, category, sort, limit, offset }) => {
      try {
        return text(await searchPlugins(client, { query, platform, category, sort, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_plugin",
    "Get Hangar project details, stats, license, links, keywords, and supported platform versions.",
    { project: projectSchema },
    async ({ project }) => {
      try {
        return text(await getPlugin(client, project));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_versions",
    "List Hangar project versions with channel, author, review state, files, and sizes.",
    {
      project: projectSchema,
      channel: optionalText("Optional channel name filter, for example Release or Beta."),
      platform: optionalPlatformSchema,
      platform_version: z.string().trim().max(50).optional().describe("Optional Minecraft version filter, for example 1.21.4."),
      limit: limitSchema,
      offset: offsetSchema,
    },
    async ({ project, channel, platform, platform_version, limit, offset }) => {
      try {
        return text(
          await listVersions(client, project, {
            channel,
            platform,
            platformVersion: platform_version,
            limit,
            offset,
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_version",
    "Get one Hangar version's details, channel, dependencies, files, hashes, and download URLs.",
    { project: projectSchema, version: versionSchema },
    async ({ project, version }) => {
      try {
        return text(await getVersion(client, project, version));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_channels",
    "List release channels seen in a project's public versions, with flags and version counts.",
    { project: projectSchema },
    async ({ project }) => {
      try {
        return text(await listChannels(client, project));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_download_url",
    "Resolve the download URL, file name, size, and SHA-256 for a Hangar version and platform. Does not download the file.",
    { project: projectSchema, version: versionSchema, platform: platformSchema },
    async ({ project, version, platform }) => {
      try {
        return text(await getDownloadUrl(client, project, version, platform));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
