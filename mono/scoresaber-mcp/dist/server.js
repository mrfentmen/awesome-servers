import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatLeaderboards, leaderboards } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "scoresaber-mcp", version: "1.0.0" });
    server.tool("get_leaderboards", "ScoreSaber map leaderboards with play counts and star ratings.", { page: z.number().int().min(1).max(50).default(1) }, async ({ page }) => {
        try {
            return text(formatLeaderboards(page, await leaderboards(page)));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
