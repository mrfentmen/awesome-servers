import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatGiveaway, formatGiveaways, giveaway, giveaways } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "gamerpower-mcp", version: "1.0.0" });
    server.tool("get_giveaways", "Live game giveaways and freebies, newest first.", {
        platform: z
            .string()
            .min(1)
            .optional()
            .describe("pc, steam, epic-games-store, gog, ps5, xbox-series-x-s, switch and more"),
        limit: z.number().int().min(1).max(50).default(10),
    }, async ({ platform, limit }) => {
        try {
            return text(formatGiveaways(platform, await giveaways(platform, limit)));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_giveaway", "One giveaway with its worth, platforms and end date.", { id: z.string().min(1).describe("GamerPower giveaway id, from get_giveaways") }, async ({ id }) => {
        try {
            return text(formatGiveaway(await giveaway(id)));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
