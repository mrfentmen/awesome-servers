import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  RomdatError,
  exportReport,
  findMissing,
  hashFile,
  identifyFile,
  parseDat,
  verifyFile,
} from "./dat.js";

const VERSION = "1.0.0";

const pathSchema = (label: string) => z.string().trim().min(1).max(4096).describe(label);

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof RomdatError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer() {
  const server = new McpServer({ name: "romdat-mcp", version: VERSION });

  server.tool(
    "parse_dat",
    "Parse a Logiqx XML DAT file and show its header, game count, ROM entry count, total size, and sample games.",
    {
      datPath: pathSchema("Path to a Logiqx XML DAT file, for example a No-Intro or Redump DAT."),
    },
    async ({ datPath }) => {
      try {
        return textResult(await parseDat(datPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "hash_file",
    "Hash one local file and report size, CRC32, MD5, SHA1, and SHA256. This tool only reads the file.",
    {
      filePath: pathSchema("Path to the local file to hash."),
    },
    async ({ filePath }) => {
      try {
        return textResult(await hashFile(filePath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "verify_file",
    "Check one local file against a Logiqx XML DAT by size and hashes. Reports MATCH with game and ROM, or NO MATCH.",
    {
      datPath: pathSchema("Path to a Logiqx XML DAT file."),
      filePath: pathSchema("Path to the local file to verify."),
    },
    async ({ datPath, filePath }) => {
      try {
        return textResult(await verifyFile(datPath, filePath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "identify_file",
    "Identify one local file by searching a single DAT file or all .dat and .xml DAT files in a directory.",
    {
      filePath: pathSchema("Path to the local file to identify."),
      datPath: pathSchema("Path to a DAT file or a directory of DAT files."),
    },
    async ({ filePath, datPath }) => {
      try {
        return textResult(await identifyFile(filePath, datPath));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "find_missing",
    "Scan a ROM directory and list DAT ROM entries that no file matches, plus the count of extra files not in the DAT.",
    {
      datPath: pathSchema("Path to a Logiqx XML DAT file."),
      romDirectory: pathSchema("Path to the directory that holds your files."),
      limit: z.number().int().min(1).max(500).optional().describe("Maximum missing entries to list, 1 to 500. Default 50."),
    },
    async ({ datPath, romDirectory, limit }) => {
      try {
        return textResult(await findMissing(datPath, romDirectory, limit));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "export_report",
    "Scan a ROM directory against a DAT and write a full JSON or Markdown report to a local file.",
    {
      datPath: pathSchema("Path to a Logiqx XML DAT file."),
      romDirectory: pathSchema("Path to the directory that holds your files."),
      outputPath: pathSchema("Path where the report file is written."),
      format: z
        .enum(["markdown", "json"])
        .optional()
        .describe("Report format: markdown or json. Default markdown."),
    },
    async ({ datPath, romDirectory, outputPath, format }) => {
      try {
        return textResult(await exportReport(datPath, romDirectory, outputPath, format));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
