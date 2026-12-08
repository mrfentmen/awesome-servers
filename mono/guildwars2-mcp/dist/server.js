import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { build, item } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "guildwars2-mcp", version: "1.0.0" });
    server.tool("get_item", "Guild Wars 2 item: type, rarity, level, binding and description.", { id: z.number().int().positive().describe("Item id from the Guild Wars 2 API, like 46731") }, async ({ id }) => {
        try {
            return text(await item(id));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_build", "Current Guild Wars 2 game build number.", {}, async () => {
        try {
            return text(await build());
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
