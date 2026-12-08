/**
 * MetaCPAN — Search CPAN Perl module releases. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against fastapi.metacpan.org.
 */
const API = "https://fastapi.metacpan.org/v1";
export class MetaCpanError extends Error {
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
            headers: { "user-agent": "metacpan-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new MetaCpanError(`MetaCPAN returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof MetaCpanError)
            throw e;
        if (e.name === "AbortError")
            throw new MetaCpanError("MetaCPAN request timed out");
        throw new MetaCpanError(`MetaCPAN request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function search(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new MetaCpanError("query must not be empty");
    const size = Math.min(100, Math.max(1, limit));
    const body = await get(`${API}/release/_search?q=${encodeURIComponent(q)}&size=${size}`);
    const items = rows(at(body, "hits.hits"));
    if (items.length === 0)
        return `MetaCPAN found nothing for "${q}".`;
    const total = val(at(body, "hits.total.value")) || val(at(body, "hits.total"));
    const lines = items.map((r, i) => {
        const name = val(at(r, "_source.name"));
        const abstract = val(at(r, "_source.abstract"));
        return `${i + 1}. ${name}${abstract === "" ? "" : ` — ${abstract}`}`;
    });
    return [`MetaCPAN releases for "${q}" — ${total} total, showing ${items.length}`, "", ...lines].join("\n");
}
