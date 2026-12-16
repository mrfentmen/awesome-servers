import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { leagueState } from "./api.js";
const text = (t) => ({ content: [{ type: "text", text: t }] });
const fail = (t) => ({ content: [{ type: "text", text: t }], isError: true });
const errorMessage = (e) => `Error: ${e instanceof Error ? e.message : String(e)}`;
export function createServer() {
    const server = new McpServer({ name: "sleeper-mcp", version: "1.0.0" });
    server.tool("league_state", "Current NFL season, week and season type", {}, async ({}) => {
        try {
            return text(await leagueState());
        }
        catch (e) {
            return fail(errorMessage(e));
        }
    });
    return server;
}
