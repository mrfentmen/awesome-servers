import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { LOG_TYPES, LgsmClient, LgsmError } from "./linuxgsm.js";

const VERSION = "1.0.0";
const client = new LgsmClient();

const serverDirSchema = z.string().trim().min(1).max(4096).optional().describe("Folder that holds the LinuxGSM server folders. Default is the LINUXGSM_DIR environment variable.");
const allowlistSchema = z.array(z.string().trim().min(1).max(64)).min(1).max(100).describe("Allowed server folder names. The requested server must be in this list.");
const serverSchema = z.string().trim().min(1).max(64).describe("LinuxGSM server folder name, for example csgoserver.");
const timeoutSchema = z.number().int().min(100).max(300000).optional().describe("Process timeout in milliseconds. Default 60000.");

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof LgsmError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "linuxgsm-mcp", version: VERSION });

  server.tool(
    "list_servers",
    "List LinuxGSM server folders under serverDir. Finds folders that contain a script with the same name. Optional allowlist marks each server as allowed or not allowed.",
    {
      serverDir: serverDirSchema,
      allowlist: z.array(z.string().trim().min(1).max(64)).min(1).max(100).optional().describe("Optional allowlist used to mark servers as allowed or not allowed."),
    },
    async ({ serverDir, allowlist }) => {
      try {
        return textResult(await client.listServers(serverDir, allowlist));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_status",
    "Run the LinuxGSM server script with the status command. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      timeoutMs: timeoutSchema,
    },
    async ({ server, allowlist, serverDir, timeoutMs }) => {
      try {
        return textResult(await client.getStatus(server, allowlist, serverDir, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_details",
    "Run the LinuxGSM server script with the details command. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      timeoutMs: timeoutSchema,
    },
    async ({ server, allowlist, serverDir, timeoutMs }) => {
      try {
        return textResult(await client.getDetails(server, allowlist, serverDir, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_logs",
    "Read the newest log file for a LinuxGSM server from its log folder. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      logType: z.enum(LOG_TYPES).optional().describe('Log folder: "script", "server", or "console". Default "script".'),
      lines: z.number().int().min(1).max(1000).optional().describe("How many lines to return from the end of the log. Default 50."),
    },
    async ({ server, allowlist, serverDir, logType, lines }) => {
      try {
        return textResult(
          await client.getLogs(server, allowlist, {
            ...(serverDir !== undefined ? { serverDir } : {}),
            ...(logType !== undefined ? { logType } : {}),
            ...(lines !== undefined ? { lines } : {}),
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "start_server",
    "PRIVILEGED: run the LinuxGSM server script with the start command. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      timeoutMs: timeoutSchema,
    },
    async ({ server, allowlist, serverDir, timeoutMs }) => {
      try {
        return textResult(await client.startServer(server, allowlist, serverDir, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "stop_server",
    "PRIVILEGED: run the LinuxGSM server script with the stop command. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      timeoutMs: timeoutSchema,
    },
    async ({ server, allowlist, serverDir, timeoutMs }) => {
      try {
        return textResult(await client.stopServer(server, allowlist, serverDir, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "restart_server",
    "PRIVILEGED: run the LinuxGSM server script with the restart command. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      timeoutMs: timeoutSchema,
    },
    async ({ server, allowlist, serverDir, timeoutMs }) => {
      try {
        return textResult(await client.restartServer(server, allowlist, serverDir, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "update_server",
    "PRIVILEGED: run the LinuxGSM server script with the update command. The server must be in the allowlist.",
    {
      server: serverSchema,
      allowlist: allowlistSchema,
      serverDir: serverDirSchema,
      timeoutMs: timeoutSchema,
    },
    async ({ server, allowlist, serverDir, timeoutMs }) => {
      try {
        return textResult(await client.updateServer(server, allowlist, serverDir, timeoutMs));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
