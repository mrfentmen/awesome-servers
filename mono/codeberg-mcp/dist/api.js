/**
 * Codeberg — Search public repositories hosted on Codeberg. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against codeberg.org.
 */
const API = "https://codeberg.org/api/v1";
export class CodebergError extends Error {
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
            headers: { "user-agent": "codeberg-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new CodebergError(`Codeberg returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof CodebergError)
            throw e;
        if (e.name === "AbortError")
            throw new CodebergError("Codeberg request timed out");
        throw new CodebergError(`Codeberg request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function repos(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new CodebergError("query must not be empty");
    const size = Math.min(50, Math.max(1, limit));
    const body = await get(`${API}/repos/search?q=${encodeURIComponent(q)}&limit=${size}`);
    const items = rows(at(body, "data"));
    if (items.length === 0)
        return `Codeberg found no repositories for "${q}".`;
    const lines = items.map((r, i) => {
        const name = val(at(r, "full_name"));
        const stars = at(r, "stars_count");
        const desc = val(at(r, "description"));
        const bits = [typeof stars === "number" ? `${stars} stars` : "", desc].filter((b) => b !== "").join(" · ");
        return `${i + 1}. ${name}${bits === "" ? "" : ` — ${bits}`}`;
    });
    return [`Codeberg repositories for "${q}" — showing ${items.length}`, "", ...lines].join("\n");
}
