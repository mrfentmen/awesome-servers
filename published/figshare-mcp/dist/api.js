/**
 * Figshare — Search open research outputs published on Figshare, with DOIs and links. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.figshare.com.
 */
const API = "https://api.figshare.com/v2";
export class FigshareError extends Error {
}
const val = (v) => {
    if (typeof v === "string")
        return v;
    if (typeof v === "number")
        return Number.isFinite(v) ? String(v) : "";
    if (Array.isArray(v))
        return v.length > 0 ? val(v[0]) : "";
    if (v && typeof v === "object") {
        const o = v;
        if ("en" in o)
            return val(o.en);
        const first = Object.values(o)[0];
        return first === undefined ? "" : val(first);
    }
    return "";
};
const at = (o, path) => path === "" ? o : path.split(".").reduce((acc, k) => (acc && typeof acc === "object" ? acc[k] : undefined), o);
const rows = (v) => (Array.isArray(v) ? v : []);
async function get(url, init, timeoutMs = 25000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            ...init,
            signal: ctrl.signal,
            headers: { "user-agent": "figshare-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new FigshareError(`Figshare returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof FigshareError)
            throw e;
        if (e.name === "AbortError")
            throw new FigshareError("Figshare request timed out");
        throw new FigshareError(`Figshare request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function search(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new FigshareError("query must not be empty");
    const size = Math.min(100, Math.max(1, limit));
    const body = await get(`${API}/articles/search`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ search_for: q, page_size: size, order: "published_date", order_direction: "desc" }),
    });
    const items = rows(body);
    if (items.length === 0)
        return `Figshare found nothing for "${q}".`;
    const lines = items.map((r, i) => {
        const title = val(at(r, "title"));
        const doi = val(at(r, "doi"));
        return `${i + 1}. ${title}${doi === "" ? "" : ` — ${doi}`}`;
    });
    return [`Figshare items for "${q}" — ${items.length} shown`, "", ...lines].join("\n");
}
