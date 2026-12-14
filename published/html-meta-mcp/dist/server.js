import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { meta, httpInfo, robots } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const textError = (t) => ({ content: [{ type: "text", text: t }], isError: true });
const READ_ONLY = { readOnlyHint: true, openWorldHint: true };
const error = (e) => `Error: ${e instanceof Error ? e.message : String(e)}`;
export function createServer() {
    const server = new McpServer({ name: "html-meta-mcp", version: "1.0.0" });
    server.registerTool("meta", {
        title: "Meta",
        description: "Meta and open graph tags for a URL.",
        inputSchema: z.object({ url: z.string().describe("URL to inspect.") }),
        annotations: READ_ONLY,
    }, async (args) => {
        try {
            return text(await meta(args));
        }
        catch (e) {
            return textError(error(e));
        }
    });
    server.registerTool("http_info", {
        title: "HTTP info",
        description: "Status code, content type, length, server and cache headers for a URL, fetched without pulling the body.",
        inputSchema: z.object({ url: z.string().describe("URL to inspect.") }),
        annotations: READ_ONLY,
    }, async (args) => {
        try {
            return text(await httpInfo(args));
        }
        catch (e) {
            return textError(error(e));
        }
    });
    server.registerTool("robots", {
        title: "Robots rules",
        description: "Fetch a site's robots.txt and report the crawl rules and sitemaps it declares.",
        inputSchema: z.object({ url: z.string().describe("Site URL; /robots.txt is appended to its origin.") }),
        annotations: READ_ONLY,
    }, async (args) => {
        try {
            return text(await robots(args));
        }
        catch (e) {
            return textError(error(e));
        }
    });
    return server;
}
