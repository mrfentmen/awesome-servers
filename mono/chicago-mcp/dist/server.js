import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { recentCrimes } from "./api.js";
const text = (t) => ({ content: [{ type: "text", text: t }] });
const fail = (t) => ({ content: [{ type: "text", text: t }], isError: true });
const errorMessage = (e) => `Error: ${e instanceof Error ? e.message : String(e)}`;
export function createServer() {
    const server = new McpServer({ name: "chicago-mcp", version: "1.0.0" });
    server.tool("recent_crimes", "Most recent crime reports in Chicago", { limit: z.number().int().min(1).max(100).default(10).describe("How many reports") }, async ({ limit }) => {
        try {
            return text(await recentCrimes(limit));
        }
        catch (e) {
            return fail(errorMessage(e));
        }
    });
    return server;
}
