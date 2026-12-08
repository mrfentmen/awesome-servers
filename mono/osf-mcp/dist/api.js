/**
 * OSF — Search projects on the Open Science Framework, the free research workspace. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.osf.io.
 */
const API = "https://api.osf.io/v2";
export class OsfError extends Error {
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
            headers: { "user-agent": "osf-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new OsfError(`OSF returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof OsfError)
            throw e;
        if (e.name === "AbortError")
            throw new OsfError("OSF request timed out");
        throw new OsfError(`OSF request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function search(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new OsfError("query must not be empty");
    const size = Math.min(100, Math.max(1, limit));
    const body = await get(`${API}/nodes/?filter[title]=${encodeURIComponent(q)}&page[size]=${size}`);
    const items = rows(at(body, "data"));
    if (items.length === 0)
        return `OSF found no projects for "${q}".`;
    const total = val(at(body, "links.meta.total"));
    const lines = items.map((r, i) => {
        const title = val(at(r, "attributes.title"));
        const created = val(at(r, "attributes.date_created")).slice(0, 10);
        return `${i + 1}. ${title}${created === "" ? "" : ` — created ${created}`}`;
    });
    const head = `OSF projects for "${q}"${total === "" ? "" : ` — ${total} total`}, showing ${items.length}`;
    return [head, "", ...lines].join("\n");
}
