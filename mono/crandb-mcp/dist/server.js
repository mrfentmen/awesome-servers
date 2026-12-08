import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { packageInfo } from "./api.js";
const text = (t) => ({ content: [{ type: "text", text: t }] });
const fail = (t) => ({ content: [{ type: "text", text: t }], isError: true });
const errorMessage = (e) => `Error: ${e instanceof Error ? e.message : String(e)}`;
export function createServer() {
    const server = new McpServer({ name: "crandb-mcp", version: "1.0.0" });
    server.tool("package", "Details for one CRAN package", { name: z.string().min(1).describe("Package name, e.g. ggplot2") }, async ({ name }) => {
        try {
            return text(await packageInfo(name));
        }
        catch (e) {
            return fail(errorMessage(e));
        }
    });
    return server;
}
