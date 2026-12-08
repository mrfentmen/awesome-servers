import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatMatch, match } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "dota-matches-mcp", version: "1.0.0" });
    server.tool("get_match", "One Dota 2 match: winner, score, duration and top players.", { matchId: z.string().min(1).describe("Dota 2 match id") }, async ({ matchId }) => {
        try {
            return text(formatMatch(await match(matchId)));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
