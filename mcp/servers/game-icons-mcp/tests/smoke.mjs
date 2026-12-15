import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], { stdio: ["pipe", "pipe", "pipe"] });

let stderr = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk) => {
  stderr += chunk;
});

let nextId = 1;
const pending = new Map();
const lines = createInterface({ input: child.stdout });
lines.on("line", (line) => {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    return;
  }
  if (typeof message.id === "number" && pending.has(message.id)) {
    const { resolve, reject, timer } = pending.get(message.id);
    pending.delete(message.id);
    clearTimeout(timer);
    if (message.error) reject(new Error(message.error.message ?? JSON.stringify(message.error)));
    else resolve(message.result);
  }
});

function rpc(method, params, timeoutMs = 30_000) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Timeout waiting for ${method}`));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
}

function notify(method, params) {
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method, params })}\n`);
}

function textOf(result) {
  return (result.content ?? []).find((item) => item.type === "text")?.text ?? "";
}

function fail(message) {
  process.stderr.write(`smoke failed: ${message}\n`);
  if (stderr.trim()) process.stderr.write(`server stderr:\n${stderr}\n`);
  child.kill();
  process.exit(1);
}

process.on("uncaughtException", (error) => fail(error.message));
process.on("unhandledRejection", (error) => fail(error instanceof Error ? error.message : String(error)));

async function callTool(name, args) {
  const result = await rpc("tools/call", { name, arguments: args });
  if (result.isError) throw new Error(`${name} returned an error: ${textOf(result)}`);
  return result;
}

async function main() {
  const init = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "game-icons-mcp-smoke", version: "1.0.0" },
  });
  if (!init?.serverInfo?.name) throw new Error("initialize did not return serverInfo");
  notify("notifications/initialized", {});

  const listed = await rpc("tools/list", {});
  const names = (listed.tools ?? []).map((tool) => tool.name).sort();
  const expected = [
    "build_attribution",
    "download_png",
    "download_svg",
    "get_icon",
    "list_categories",
    "search_icons",
  ];
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`unexpected tools: ${names.join(", ")}`);
  }

  const search = textOf(await callTool("search_icons", { query: "shield", limit: 5 }));
  if (!search.includes("Icons:")) throw new Error("search output missing header");
  if (!search.includes("CC BY 3.0")) throw new Error("search output missing licence note");
  const refMatch = search.match(/\(([a-z0-9-]+\/[a-z0-9-]+)\)/);
  if (!refMatch) throw new Error("search output missing author/slug reference");
  const iconRef = refMatch[1];

  const info = textOf(await callTool("get_icon", { icon: iconRef }));
  if (!info.includes("Credit: Icons made by")) throw new Error("icon output missing credit");
  if (!info.includes("https://game-icons.net/icons/ffffff/000000/1x1/")) throw new Error("icon output missing asset URL");

  const svg = textOf(await callTool("download_svg", { icon: iconRef }));
  if (!svg.includes("<svg")) throw new Error("SVG output missing svg markup");
  if (!svg.includes("Credit: Icons made by")) throw new Error("SVG output missing credit");

  const pngResult = await callTool("download_png", { icon: iconRef });
  const image = (pngResult.content ?? []).find((item) => item.type === "image");
  if (!image || image.mimeType !== "image/png" || !image.data || image.data.length < 50) {
    throw new Error("PNG result missing image data");
  }
  if (!textOf(pngResult).includes("Credit: Icons made by")) throw new Error("PNG text missing credit");

  const categories = textOf(await callTool("list_categories", {}));
  if (!categories.includes("Tag categories on game-icons.net")) throw new Error("categories output missing tags");
  if (!categories.includes("Icon authors")) throw new Error("categories output missing authors");
  if (!categories.includes("- lorc:")) throw new Error("categories output missing lorc");

  const attribution = textOf(await callTool("build_attribution", { icons: [iconRef] }));
  if (!attribution.includes("Icons made by")) throw new Error("attribution output missing credit");

  const badIcon = await rpc("tools/call", { name: "get_icon", arguments: { icon: "nope/nope" } });
  if (!badIcon.isError) throw new Error("unknown icon should return an error result");

  process.stdout.write(`smoke ok: 6 tools, live search/get/svg/png/categories/attribution (${iconRef})\n`);
  lines.close();
  child.kill();
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
