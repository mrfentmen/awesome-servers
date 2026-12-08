/**
 * EU Open Data — Search the European Union open data portal. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against data.europa.eu.
 */
const API = "https://data.europa.eu/api/hub/search";
export class EuropeDataError extends Error {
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
            headers: { "user-agent": "europe-data-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new EuropeDataError(`EU Open Data returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof EuropeDataError)
            throw e;
        if (e.name === "AbortError")
            throw new EuropeDataError("EU Open Data request timed out");
        throw new EuropeDataError(`EU Open Data request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function datasets(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new EuropeDataError("query must not be empty");
    const size = Math.min(100, Math.max(1, limit));
    const body = await get(`${API}/search?q=${encodeURIComponent(q)}&limit=${size}`);
    const items = rows(at(body, "result.results"));
    if (items.length === 0)
        return `EU Open Data found nothing for "${q}".`;
    const total = val(at(body, "result.count"));
    const lines = items.map((r, i) => {
        const title = val(at(r, "title"));
        const publisher = val(at(r, "publisher.name")) || val(at(r, "catalog.title"));
        return `${i + 1}. ${title}${publisher === "" ? "" : ` — ${publisher}`}`;
    });
    return [`EU datasets for "${q}" — ${total} total, showing ${items.length}`, "", ...lines].join("\n");
}
