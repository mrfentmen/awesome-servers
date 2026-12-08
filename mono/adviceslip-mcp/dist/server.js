import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { randomAdvice } from "./api.js";
const text = (t) => ({ content: [{ type: "text", text: t }] });
const fail = (t) => ({ content: [{ type: "text", text: t }], isError: true });
const errorMessage = (e) => `Error: ${e instanceof Error ? e.message : String(e)}`;
export function createServer() {
    const server = new McpServer({ name: "adviceslip-mcp", version: "1.0.0" });
    server.tool("random_advice", "One random piece of advice", {}, async ({}) => {
        try {
            return text(await randomAdvice());
        }
        catch (e) {
            return fail(errorMessage(e));
        }
    });
    return server;
}
