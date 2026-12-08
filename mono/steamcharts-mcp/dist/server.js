import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { allTimePeaks, formatHistory, formatPeaks, formatRanked, history, normaliseAppId, topGames, trending, } from "./api.js";
const text = (value) => ({ content: [{ type: "text", text: value }] });
const failed = (error) => text(`Error: ${error instanceof Error ? error.message : String(error)}`);
export function createServer() {
    const server = new McpServer({ name: "steamcharts-mcp", version: "1.0.0" });
    server.tool("get_history", "Monthly average and peak concurrent players for one Steam app, newest first.", {
        appid: z.string().min(1).describe("Steam app id, or a store or SteamCharts URL"),
        months: z.number().int().min(1).max(120).default(12),
    }, async ({ appid, months }) => {
        try {
            const id = normaliseAppId(appid);
            const data = await history(id);
            return text(formatHistory(`${data.title} (app ${id})`, data.points.slice(0, months)));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("get_all_time_peak", "The highest concurrent player count on record for one Steam app, and the month it happened.", { appid: z.string().min(1) }, async ({ appid }) => {
        try {
            const id = normaliseAppId(appid);
            const data = await history(id);
            const peaks = data.points.filter((point) => point.peak !== null);
            if (peaks.length === 0)
                return text(`${data.title} has no peak figures on SteamCharts.`);
            const best = peaks.reduce((top, point) => ((point.peak ?? 0) > (top.peak ?? 0) ? point : top));
            return text(`# ${data.title} (app ${id})\n\nAll-time peak: ${best.peak?.toLocaleString("en-US")} in ${best.month}`);
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("top_games", "The live Steam charts: the games with the most concurrent players right now.", { limit: z.number().int().min(1).max(50).default(10) }, async ({ limit }) => {
        try {
            return text(formatRanked("Top games by current players", await topGames(limit)));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("trending_games", "Games climbing fastest over the last 24 hours.", { limit: z.number().int().min(1).max(50).default(10) }, async ({ limit }) => {
        try {
            return text(formatRanked("Trending in 24 hours", await trending(limit)));
        }
        catch (error) {
            return failed(error);
        }
    });
    server.tool("all_time_peaks", "The biggest concurrent player peaks in Steam history.", { limit: z.number().int().min(1).max(50).default(10) }, async ({ limit }) => {
        try {
            return text(formatPeaks(await allTimePeaks(limit)));
        }
        catch (error) {
            return failed(error);
        }
    });
    return server;
}
