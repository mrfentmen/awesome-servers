const UA = "mrfentmen-html-meta-mcp/1.0 (https://github.com/mrfentmen)";
export class HtmlmetaError extends Error {
}
function attr(html, name) {
    const re = new RegExp(`(?:name|property)="${name}"[^>]*content="([^"]*)"`, "i");
    const m = html.match(re);
    if (m)
        return decodeEntities(m[1]).trim();
    const re2 = new RegExp(`content="([^"]*)"[^>]*(?:name|property)="${name}"`, "i");
    const m2 = html.match(re2);
    return m2 ? decodeEntities(m2[1]).trim() : null;
}
function decodeEntities(s) {
    return s
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&nbsp;/g, " ");
}
function first(html, regex) {
    const m = html.match(regex);
    return m ? decodeEntities(m[1]).replace(/\s+/g, " ").trim() : null;
}
export async function meta(args) {
    const raw = (args.url ?? "").trim();
    if (!raw)
        throw new HtmlmetaError("Provide a URL");
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let res;
    try {
        res = await fetch(url, {
            headers: { "User-Agent": UA, Accept: "text/html" },
            redirect: "follow",
            signal: AbortSignal.timeout(15000),
        });
    }
    catch (e) {
        throw new HtmlmetaError(`Could not fetch ${url}: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (!res.ok)
        throw new HtmlmetaError(`HTTP ${res.status} from ${url}`);
    const html = (await res.text()).slice(0, 400000);
    const title = attr(html, "og:title") ?? first(html, /<title[^>]*>([^<]*)<\/title>/i) ?? "no title";
    const description = attr(html, "og:description") ?? attr(html, "description") ?? "no description";
    const image = attr(html, "og:image");
    const site = attr(html, "og:site_name");
    const type = attr(html, "og:type");
    const canonical = first(html, /<link[^>]*rel="canonical"[^>]*href="([^"]*)"/i);
    const author = attr(html, "author");
    const published = attr(html, "article:published_time");
    const lines = [
        `URL: ${url}`,
        `Title: ${title.slice(0, 200)}`,
        `Description: ${description.slice(0, 300)}`,
    ];
    if (site)
        lines.push(`Site: ${site}`);
    if (type)
        lines.push(`Type: ${type}`);
    if (image)
        lines.push(`Image: ${image}`);
    if (canonical)
        lines.push(`Canonical: ${canonical}`);
    if (author)
        lines.push(`Author: ${author}`);
    if (published)
        lines.push(`Published: ${published.slice(0, 10)}`);
    return lines.join("\n");
}
// ---- muxC tools:
function normaliseUrl(raw) {
    const value = raw.trim();
    if (!value)
        throw new HtmlmetaError("Provide a URL");
    return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}
async function fetchText(url, accept, timeout = 15000) {
    let res;
    try {
        res = await fetch(url, {
            headers: { "User-Agent": UA, Accept: accept },
            redirect: "follow",
            signal: AbortSignal.timeout(timeout),
        });
    }
    catch (e) {
        throw new HtmlmetaError(`Could not fetch ${url}: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (!res.ok)
        throw new HtmlmetaError(`HTTP ${res.status} from ${url}`);
    return { res, body: await res.text() };
}
export async function httpInfo(args) {
    const url = normaliseUrl(args.url ?? "");
    const started = Date.now();
    let res;
    try {
        res = await fetch(url, {
            headers: { "User-Agent": UA, Accept: "*/*" },
            redirect: "follow",
            signal: AbortSignal.timeout(15000),
        });
    }
    catch (e) {
        throw new HtmlmetaError(`Could not fetch ${url}: ${e instanceof Error ? e.message : String(e)}`);
    }
    const elapsed = Date.now() - started;
    if (res.body) {
        try {
            await res.body.cancel();
        }
        catch {
            // the body is discarded either way; a failed cancel does not change the headers
        }
    }
    const h = res.headers;
    const lines = [
        `URL: ${url}`,
        `Final URL: ${res.url || url}`,
        `Status: ${res.status} ${res.statusText}`.trim(),
        `Content type: ${h.get("content-type") ?? "not reported"}`,
        `Content length: ${h.get("content-length") ?? "not reported"}`,
        `Server: ${h.get("server") ?? "not reported"}`,
        `Cache control: ${h.get("cache-control") ?? "not reported"}`,
        `ETag: ${h.get("etag") ?? "not reported"}`,
        `Last modified: ${h.get("last-modified") ?? "not reported"}`,
        `Response time: ${elapsed} ms`,
    ];
    if (res.redirected)
        lines.push("Redirected: yes");
    const hsts = h.get("strict-transport-security");
    if (hsts)
        lines.push(`HSTS: ${hsts}`);
    return lines.join("\n");
}
export async function robots(args) {
    const target = normaliseUrl(args.url ?? "");
    const origin = new URL(target).origin;
    const robotsUrl = `${origin}/robots.txt`;
    let res;
    try {
        res = await fetch(robotsUrl, {
            headers: { "User-Agent": UA, Accept: "text/plain" },
            redirect: "follow",
            signal: AbortSignal.timeout(15000),
        });
    }
    catch (e) {
        throw new HtmlmetaError(`Could not fetch ${robotsUrl}: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (res.status === 404)
        return `${robotsUrl} is not there (HTTP 404), so the site declares no crawl rules.`;
    if (!res.ok)
        throw new HtmlmetaError(`HTTP ${res.status} from ${robotsUrl}`);
    const body = (await res.text()).slice(0, 200000);
    const groups = [];
    const sitemaps = [];
    let current = null;
    for (const raw of body.split("\n")) {
        const line = raw.replace(/#.*$/, "").trim();
        if (!line)
            continue;
        const [keyRaw, ...rest] = line.split(":");
        const key = keyRaw.trim().toLowerCase();
        const value = rest.join(":").trim();
        if (key === "sitemap") {
            sitemaps.push(value);
            continue;
        }
        if (key === "user-agent") {
            if (!current || current.allow + current.disallow > 0) {
                current = { agents: [], allow: 0, disallow: 0 };
                groups.push(current);
            }
            current.agents.push(value);
            continue;
        }
        if (!current)
            continue;
        if (key === "allow")
            current.allow++;
        else if (key === "disallow")
            current.disallow++;
        else if (key === "crawl-delay")
            current.delay = value;
    }
    const rules = groups.filter((g) => g.agents.length);
    if (!rules.length && !sitemaps.length)
        return `${robotsUrl} replies ${res.status} but declares no rules and no sitemaps.`;
    return [
        `robots.txt for ${origin} (${body.length} characters)`,
        `User-agent groups: ${rules.length}`,
        ...rules.map((g, i) => {
            const delay = g.delay ? ` | crawl-delay ${g.delay}` : "";
            return `${i + 1}. ${g.agents.join(", ")} — ${g.allow} allow, ${g.disallow} disallow${delay}`;
        }),
        `Sitemaps: ${sitemaps.length}`,
        ...sitemaps.map((s) => `  ${s}`),
    ].join("\n");
}
