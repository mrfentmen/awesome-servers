import { marked } from "marked";
export class MdError extends Error {
}
export async function toHtml(args) {
    const md = args.markdown ?? "";
    if (!md.trim())
        throw new MdError("Provide markdown text");
    const html = await marked.parse(md);
    return html.slice(0, 8000);
}
export async function headings(args) {
    const md = args.markdown ?? "";
    const lines = md.split("\n");
    const out = [];
    for (const line of lines) {
        const m = /^(#{1,6})\s+(.*)$/.exec(line);
        if (m)
            out.push(`${"  ".repeat(m[1].length - 1)}${m[1].length}. ${m[2]}`);
    }
    return out.join("\n") || "No headings found";
}
// ---- muxC tools:
// ---- gap4d1 tools:
async function markdownGithub(path) {
    const res = await fetch(`https://api.github.com${path}`, {
        headers: { "User-Agent": "mrfentmen-markdown-mcp/1.0", Accept: "application/vnd.github+json" },
        signal: AbortSignal.timeout(20000),
    });
    if (!res.ok)
        throw new MdError(`GitHub returned HTTP ${res.status}`);
    return await res.json();
}
export async function emojiShortcodes(args) {
    const data = await markdownGithub("/emojis");
    const query = (args.query ?? "").toLowerCase();
    const limit = Math.max(1, Math.min(Math.floor(args.limit ?? 15), 40));
    const rows = Object.entries(data).filter(([name]) => name.includes(query));
    return `GitHub Markdown emoji shortcodes: ${rows.length} matches\n` + rows.slice(0, limit).map(([name, url]) => `:${name.slice(0, 100)}: | ${String(url).slice(0, 400)}`).join("\n");
}
export async function tableToMarkdown(args) {
    const headers = (args.headers ?? []).map((h) => String(h));
    if (!headers.length)
        throw new MdError("Provide at least one column header");
    const width = headers.length;
    const cell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
    const row = (cells) => {
        const out = cells.slice(0, width).map(cell);
        while (out.length < width)
            out.push("");
        return `| ${out.join(" | ")} |`;
    };
    const align = headers.map((_, i) => {
        const a = (args.align?.[i] ?? "").trim().toLowerCase();
        return a === "left" ? ":---" : a === "center" ? ":---:" : a === "right" ? "---:" : "---";
    });
    const rows = (args.rows ?? []).map((r) => row(Array.isArray(r) ? r : []));
    return [row(headers), `| ${align.join(" | ")} |`, ...rows].join("\n");
}
export async function checkDocument(args) {
    const md = args.markdown ?? "";
    if (!md.trim())
        throw new MdError("Provide a markdown document");
    const lines = md.split("\n");
    const problems = [];
    const headings = [];
    let inFence = false;
    let fenceLine = 0;
    let fenceMarker = "";
    let fences = 0;
    lines.forEach((line, i) => {
        const fence = /^\s*(```|~~~)/.exec(line);
        if (fence) {
            if (!inFence) {
                inFence = true;
                fenceLine = i + 1;
                fenceMarker = fence[1];
            }
            else if (fence[1] === fenceMarker) {
                inFence = false;
                fences++;
            }
            return;
        }
        if (inFence)
            return;
        const h = /^(#{1,6})\s+(.*)$/.exec(line);
        if (h)
            headings.push({ level: h[1].length, text: h[2].trim(), line: i + 1 });
    });
    if (inFence)
        problems.push(`line ${fenceLine}: code fence opened with ${fenceMarker} and never closed`);
    if (!headings.length)
        problems.push("no headings: the document has no # title and no outline");
    else {
        const first = headings[0];
        if (first.level !== 1)
            problems.push(`line ${first.line}: the first heading is level ${first.level}, not a top level # title`);
        for (let i = 1; i < headings.length; i++) {
            const prev = headings[i - 1];
            const cur = headings[i];
            if (cur.level > prev.level + 1)
                problems.push(`line ${cur.line}: "${cur.text}" jumps from h${prev.level} to h${cur.level}`);
        }
        if (headings.filter((h) => h.level === 1).length > 1)
            problems.push("more than one top level # heading");
    }
    const long = lines.filter((l) => l.length > 200).length;
    if (long)
        problems.push(`${long} line(s) over 200 characters`);
    return [
        `Lines: ${lines.length} | headings: ${headings.length} | code fences: ${fences}`,
        problems.length ? `Problems: ${problems.length}` : "Problems: none",
        ...problems.map((p) => `  - ${p}`),
        problems.length ? "Verdict: needs work." : "Verdict: clean.",
    ].join("\n");
}
export async function repositoryReadme(args) {
    const owner = (args.owner ?? "").trim();
    const repo = (args.repo ?? "").trim();
    if (!owner || !repo)
        throw new MdError("Provide both an owner and a repo");
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`, {
        headers: { "User-Agent": "mrfentmen-markdown-mcp/1.0", Accept: "application/vnd.github.raw+json" },
        signal: AbortSignal.timeout(20000),
    });
    if (res.status === 404)
        throw new MdError(`${owner}/${repo} has no README, or the repository is not public.`);
    if (res.status === 403)
        throw new MdError("GitHub refused the request; the anonymous rate limit is 60 calls an hour.");
    if (!res.ok)
        throw new MdError(`GitHub returned HTTP ${res.status}`);
    const body = (await res.text()).slice(0, 60000);
    return [
        `README for ${owner}/${repo}`,
        `Source: https://github.com/${owner}/${repo}#readme`,
        "",
        body || "(the README is empty)",
    ].join("\n");
}
