const BASE = "https://steamcharts.com";
const H = {
    "User-Agent": "mrfentmen-steamcharts-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
    "Accept": "text/html,application/xhtml+xml",
};
export class SteamChartsError extends Error {
}
function decode(value) {
    return value
        .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}
function clean(value) {
    return decode(value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
}
function cells(row) {
    return [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((match) => clean(match[1]));
}
function rowsOf(table) {
    return [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((match) => cells(match[1]));
}
function tablesOf(html) {
    return [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)].map((match) => rowsOf(match[1]));
}
function appIdOf(row) {
    const match = row.match(/\/app\/(\d+)/);
    return match ? match[1] : null;
}
function toNumber(value) {
    const cleaned = value.replace(/[,%+\s]/g, "");
    if (cleaned === "" || cleaned === "-")
        return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
}
async function fetchHtml(path) {
    let response;
    try {
        response = await fetch(new URL(path, BASE), { headers: H, signal: AbortSignal.timeout(20000) });
    }
    catch (error) {
        throw new SteamChartsError(`SteamCharts unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (response.status === 404)
        throw new SteamChartsError(`SteamCharts has no page at ${path}`);
    if (!response.ok)
        throw new SteamChartsError(`SteamCharts error ${response.status}`);
    return response.text();
}
export function normaliseAppId(value) {
    const trimmed = value.trim();
    const fromUrl = trimmed.match(/(?:store\.steampowered\.com\/app|steamcharts\.com\/app)\/(\d+)/);
    const id = fromUrl ? fromUrl[1] : trimmed;
    if (!/^\d+$/.test(id))
        throw new SteamChartsError(`not a Steam app id: ${value}`);
    return id;
}
export async function history(appid) {
    const html = await fetchHtml(`/app/${appid}`);
    const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    const title = titleMatch ? clean(titleMatch[1]) : `app ${appid}`;
    const table = tablesOf(html).find((rows) => rows[0]?.includes("Month") && rows[0]?.includes("Avg. Players"));
    if (!table)
        throw new SteamChartsError(`no monthly table for app ${appid}`);
    const points = table
        .slice(1)
        .filter((row) => row.length >= 5)
        .map((row) => ({
        month: row[0],
        average: toNumber(row[1]),
        gain: toNumber(row[2]),
        gainPercent: toNumber(row[3]),
        peak: toNumber(row[4]),
    }));
    return { title, points };
}
export async function topGames(limit) {
    const tables = tablesOf(await fetchHtml("/"));
    const table = tables.find((rows) => rows[0]?.includes("Current Players") && rows[0]?.includes("Peak Players"));
    if (!table)
        throw new SteamChartsError("no top-games table on SteamCharts");
    return table
        .slice(1)
        .filter((row) => row.length >= 4 && row[1])
        .slice(0, limit)
        .map((row) => ({
        rank: toNumber(row[0]),
        name: row[1],
        appid: null,
        current: toNumber(row[2]),
        peak: toNumber(row[4] ?? ""),
        change: null,
    }));
}
export async function trending(limit) {
    const tables = tablesOf(await fetchHtml("/"));
    const table = tables.find((rows) => rows[0]?.includes("24-hour Change"));
    if (!table)
        throw new SteamChartsError("no trending table on SteamCharts");
    return table
        .slice(1)
        .filter((row) => row.length >= 4)
        .slice(0, limit)
        .map((row) => ({
        rank: null,
        name: row[0],
        appid: null,
        current: toNumber(row[3]),
        peak: null,
        change: row[1],
    }));
}
export async function allTimePeaks(limit) {
    const tables = tablesOf(await fetchHtml("/"));
    const table = tables.find((rows) => rows[0]?.includes("Peak Players") && rows[0]?.includes("Time"));
    if (!table)
        throw new SteamChartsError("no all-time peak table on SteamCharts");
    return table
        .slice(1)
        .filter((row) => row.length >= 3)
        .slice(0, limit)
        .map((row) => ({
        name: row[0],
        appid: null,
        peak: toNumber(row[1]),
        peakDate: row[2] || null,
    }));
}
function formatNumber(value) {
    return value === null ? "—" : value.toLocaleString("en-US");
}
export function formatHistory(title, points) {
    const lines = points.map((point) => `| ${point.month} | ${formatNumber(point.average)} | ${point.gain === null ? "—" : point.gain} | ${point.gainPercent === null ? "—" : `${point.gainPercent}%`} | ${formatNumber(point.peak)} |`);
    return [
        `# ${title} — monthly player history`,
        "",
        "| Month | Average | Gain | Gain % | Peak |",
        "| --- | --- | --- | --- | --- |",
        ...lines,
    ].join("\n");
}
export function formatRanked(heading, games) {
    const lines = games.map((game, index) => {
        const rank = game.rank ?? index + 1;
        const extra = game.change ? ` (${game.change})` : "";
        return `${rank}. ${game.name}${extra} — now ${formatNumber(game.current)}, 30-day peak ${formatNumber(game.peak)}`;
    });
    return `# ${heading}\n\n${lines.join("\n")}`;
}
export function formatPeaks(games) {
    const lines = games.map((game, index) => `${index + 1}. ${game.name} — ${formatNumber(game.peak)}${game.peakDate ? ` on ${game.peakDate.slice(0, 10)}` : ""}`);
    return `# All-time peak players\n\n${lines.join("\n")}`;
}
