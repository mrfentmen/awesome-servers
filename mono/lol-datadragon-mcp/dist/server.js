import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { champions, formatChampions, formatItems, items } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "lol-datadragon-mcp", version: "1.0.0" });
    server.tool("get_champions", "League of Legends champions with title and tags.", {}, async () => {
        try {
            const found = await champions();
            return text(formatChampions(found.version, found.list));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_items", "League of Legends items with their gold cost.", {}, async () => {
        try {
            const found = await items();
            return text(formatItems(found.version, found.list));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
