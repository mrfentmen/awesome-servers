import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { kpIndex } from "./api.js";
const text = (t) => ({ content: [{ type: "text", text: t }] });
const fail = (t) => ({ content: [{ type: "text", text: t }], isError: true });
const errorMessage = (e) => `Error: ${e instanceof Error ? e.message : String(e)}`;
export function createServer() {
    const server = new McpServer({ name: "noaa-space-weather-mcp", version: "1.0.0" });
    server.tool("kp_index", "Latest planetary K-index readings", {}, async ({}) => {
        try {
            return text(await kpIndex());
        }
        catch (e) {
            return fail(errorMessage(e));
        }
    });
    return server;
}
