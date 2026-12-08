import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { formatStatus, status } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "eve-status-mcp", version: "1.0.0" });
    server.tool("get_server_status", "EVE Online Tranquility player count, version and uptime.", {}, async () => {
        try {
            return text(formatStatus(await status()));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
