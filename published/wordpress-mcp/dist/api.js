const m0 = (() => {
    const BASE = "https://api.wordpress.org/plugins/info/1.0";
    const UA = "mrfentmen-wordpress-plugins-mcp/1.0 (https://github.com/mrfentmen)";
    class WpError extends Error {
    }
    async function get(url) {
        const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
        if (res.status === 429)
            throw new WpError("WordPress API rate limit hit, wait and retry");
        if (!res.ok)
            throw new WpError(`WordPress API error ${res.status}`);
        return (await res.json());
    }
    async function pluginInfo(args) {
        const slug = (args.slug ?? "").trim();
        if (!slug)
            throw new WpError("Provide a plugin slug");
        const d = await get(`${BASE}/${encodeURIComponent(slug)}.json`);
        if (d?.error)
            throw new WpError(d.error);
        return `Plugin: ${d.name ?? slug}\nVersion: ${d.version ?? "n/a"} | Requires WP: ${d.requires ?? "n/a"}\nRating: ${d.rating ?? "n/a"}/100 (${d.num_ratings ?? 0} ratings)\nDownloads: ${(d.downloads ?? 0).toLocaleString()} (active: ${(d.active_installs ?? 0).toLocaleString()})\nDescription: ${(d.short_description ?? d.sections?.description ?? "").slice(0, 300)}`;
    }
    async function searchPlugins(args) {
        const q = (args.query ?? "").trim();
        if (!q)
            throw new WpError("Provide search terms");
        const limit = Math.min(args.limit ?? 10, 30);
        const d = await get(`${BASE}/search.php?q=${encodeURIComponent(q)}&fields=name,slug,version,rating,downloads,active_installs,short_description`);
        const plugins = d?.plugins ?? [];
        if (!plugins.length)
            return "No plugins found";
        return plugins.slice(0, limit).map((p, i) => `${i + 1}. ${p.name} ${p.version ?? ""}\n   ${(p.short_description ?? "").slice(0, 110)} | ${(p.active_installs ?? 0).toLocaleString()} active`).join("\n\n");
    }
    return { WpError, pluginInfo, searchPlugins };
})();
const m1 = (() => {
    const BASE = 'https://api.wordpress.org/themes/info/1.1/';
    async function search(args) {
        const q = (args.query ?? '').trim();
        if (!q)
            return 'Provide a search query.';
        const limit = Math.max(1, Math.min(args.limit ?? 10, 30));
        const body = new URLSearchParams({
            action: 'query_themes',
            'request[search]': q,
            'request[per_page]': String(limit),
        });
        const res = await fetch(`${BASE}?${body}`, {
            headers: { 'User-Agent': 'mrfentmen-wordpress-themes-mcp/1.0', Accept: 'application/json' },
            signal: AbortSignal.timeout(20000),
        });
        if (!res.ok)
            throw new Error(`WordPress API returned ${res.status}`);
        const data = (await res.json());
        const themes = data.themes ?? [];
        if (!themes.length)
            return `No WordPress themes found for "${q}".`;
        return `WordPress themes for "${q}" (${data.info?.results ?? themes.length} total, ${themes.length} shown):\n` +
            themes
                .map((t, i) => {
                const version = t.version ? ` v${t.version}` : '';
                const rating = typeof t.rating === 'number' ? ` | rating ${t.rating.toFixed(1)}` : '';
                const downloads = t.downloaded ? ` | ${Number(t.downloaded).toLocaleString()} downloads` : '';
                return `${i + 1}. ${t.name ?? 'untitled'}${version}${rating}${downloads}`;
            })
                .join('\n');
    }
    async function themeRequest(params) {
        const body = new URLSearchParams({ action: "query_themes", ...params });
        const res = await fetch(`${BASE}?${body}`, {
            headers: { "User-Agent": "mrfentmen-wordpress-themes-mcp/1.0", Accept: "application/json" },
            signal: AbortSignal.timeout(20000),
        });
        if (!res.ok)
            throw new Error(`WordPress API returned ${res.status}`);
        return await res.json();
    }
    async function themeInfo(args) {
        const slug = (args.slug ?? "").trim();
        if (!slug)
            throw new Error("Provide a theme slug, for example twentytwentyfour.");
        const body = new URLSearchParams({ action: "theme_information", "request[slug]": slug });
        const res = await fetch(`${BASE}?${body}`, {
            headers: { "User-Agent": "mrfentmen-wordpress-themes-mcp/1.0", Accept: "application/json" },
            signal: AbortSignal.timeout(20000),
        });
        if (!res.ok)
            throw new Error(`WordPress API returned ${res.status}`);
        const t = (await res.json());
        if (!t?.slug)
            throw new Error(`wordpress.org has no theme with slug "${slug}".`);
        const tags = t.tags ? Object.values(t.tags).slice(0, 10).join(", ") : "none listed";
        return [
            `${t.name ?? slug} ${t.version ?? ""}`.trim(),
            `Slug: ${t.slug} | Author: ${t.author ?? "not reported"}`,
            `Rating: ${t.rating ?? "n/a"}/100 (${t.num_ratings ?? 0} ratings)`,
            `Active installs: ${t.active_installs != null ? Number(t.active_installs).toLocaleString() : "not reported"}`,
            `Downloads: ${t.downloaded != null ? Number(t.downloaded).toLocaleString() : "not reported"}`,
            `Last updated: ${t.last_updated ?? "not reported"}`,
            `Requires: WP ${t.requires ?? "n/a"} | PHP ${t.requires_php ?? "n/a"}`,
            `Tags: ${tags}`,
            `Homepage: ${t.homepage ?? "not reported"}`,
            `Preview: ${t.preview_url ?? "not reported"}`,
        ].join("\n");
    }
    async function themeList(args) {
        const query = (args.query ?? "").trim();
        const limit = Math.max(1, Math.min(Math.round(args.limit ?? 10), 30));
        const params = { "request[per_page]": String(limit) };
        if (query)
            params["request[search]"] = query;
        else
            params["request[browse]"] = "popular";
        const data = await themeRequest(params);
        const themes = (data?.themes ?? []);
        const label = query ? `"${query}"` : "most popular";
        if (!themes.length)
            return `No WordPress themes found for ${label}.`;
        return [
            `WordPress themes (${label}, ${data?.info?.results ?? themes.length} total, ${themes.length} shown):`,
            ...themes.map((t, i) => {
                const rating = typeof t.rating === "number" ? ` | rating ${t.rating.toFixed(1)}` : "";
                const installs = t.active_installs != null ? ` | ${Number(t.active_installs).toLocaleString()} active` : "";
                return `${i + 1}. ${t.name ?? "untitled"} v${t.version ?? "?"}${rating}${installs}`;
            }),
        ].join("\n");
    }
    async function coreReleases(args) {
        const limit = Math.max(1, Math.min(Math.round(args.limit ?? 10), 30));
        const res = await fetch("https://api.wordpress.org/core/version-check/1.7/", {
            headers: { "User-Agent": "mrfentmen-wordpress-themes-mcp/1.0", Accept: "application/json" },
            signal: AbortSignal.timeout(20000),
        });
        if (!res.ok)
            throw new Error(`WordPress version API returned ${res.status}`);
        const d = (await res.json());
        const offers = (d?.offers ?? []).slice(0, limit);
        if (!offers.length)
            return "wordpress.org returned no core update offers.";
        return [
            `WordPress core offers: ${offers.length} shown.`,
            ...offers.map((o, i) => [
                `${i + 1}. ${o.version ?? "?"} (${o.response ?? "offer"}) for ${o.locale ?? "en_US"}`,
                `   Download: ${o.download ?? "not reported"}`,
                `   Needs PHP ${o.php_version ?? "?"} and MySQL ${o.mysql_version ?? "?"}`,
                o.current ? `   Current release line: ${o.current}` : "",
            ].filter(Boolean).join("\n")),
        ].join("\n");
    }
    return { search, themeInfo, themeList, coreReleases };
})();
export const WpError = m0.WpError;
export const pluginInfo = m0.pluginInfo;
export const search = m1.search;
export const searchPlugins = m0.searchPlugins;
export const m0_searchPlugins = m0.searchPlugins;
export const m0_WpError = m0.WpError;
export const m0_pluginInfo = m0.pluginInfo;
export const themeInfo = m1.themeInfo;
export const themeList = m1.themeList;
export const coreReleases = m1.coreReleases;
export const m1_search = m1.search;
// ---- muxC tools:
// ---- gap4b4 tools:
