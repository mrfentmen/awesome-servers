import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { agents, formatAgents, formatMaps, formatRanks, formatWeapons, maps, ranks, weapons } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "valorant-api-mcp", version: "1.0.0" });
    server.tool("get_agents", "Playable Valorant agents with their roles.", {}, async () => {
        try {
            return text(formatAgents(await agents()));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_maps", "Valorant maps.", {}, async () => {
        try {
            return text(formatMaps(await maps()));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_weapons", "Valorant weapons and their credit cost.", {}, async () => {
        try {
            return text(formatWeapons(await weapons()));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_ranks", "Valorant competitive rank tiers.", {}, async () => {
        try {
            return text(formatRanks(await ranks()));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
