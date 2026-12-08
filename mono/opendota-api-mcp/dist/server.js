import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { formatHeroes, heroes } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "opendota-mcp", version: "1.0.0" });
    server.tool("get_heroes", "Every Dota 2 hero with its attribute, attack type and roles.", {}, async () => {
        try {
            return text(formatHeroes(await heroes()));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
