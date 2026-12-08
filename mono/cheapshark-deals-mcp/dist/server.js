import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { deals, formatDeals, formatStores, stores } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "cheapshark-deals-mcp", version: "1.0.0" });
    server.tool("get_deals", "Games on sale across CheapShark's stores.", {
        store: z.string().min(1).optional().describe("Store id, e.g. 1 for Steam. From get_stores"),
        limit: z.number().int().min(1).max(60).default(15),
    }, async ({ store, limit }) => {
        try {
            return text(formatDeals(store, await deals(store, limit)));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_stores", "The stores CheapShark tracks, with their ids.", {}, async () => {
        try {
            return text(formatStores(await stores()));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
