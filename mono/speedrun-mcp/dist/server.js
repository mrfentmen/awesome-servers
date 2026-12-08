import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatGame, formatGames, formatLeaderboard, game, leaderboard, searchGames } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "speedrun-mcp", version: "1.0.0" });
    server.tool("search_games", "Find games on Speedrun.com by name.", {
        name: z.string().min(1).describe("Game name, e.g. Super Mario 64"),
        limit: z.number().int().min(1).max(20).default(5),
    }, async ({ name, limit }) => {
        try {
            return text(formatGames(name, await searchGames(name, limit)));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_game", "One Speedrun.com game with its run categories.", { id: z.string().min(1).describe("Speedrun.com game id, e.g. o1y9wo6q") }, async ({ id }) => {
        try {
            const found = await game(id);
            return text(formatGame(found.game, found.categories));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_leaderboard", "Top runs for one game category.", {
        game: z.string().min(1).describe("Speedrun.com game id"),
        category: z.string().min(1).describe("Category id, from get_game"),
        top: z.number().int().min(1).max(25).default(10),
    }, async ({ game: gameId, category, top }) => {
        try {
            return text(formatLeaderboard(gameId, category, await leaderboard(gameId, category, top)));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
