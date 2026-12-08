/**
 * INSPIRE-HEP — High energy physics papers, authors and citations from INSPIRE-HEP. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against inspirehep.net.
 */
const API = "https://inspirehep.net/api";
export class InspireHepError extends Error {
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
            headers: { "user-agent": "inspirehep-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new InspireHepError(`INSPIRE-HEP returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof InspireHepError)
            throw e;
        if (e.name === "AbortError")
            throw new InspireHepError("INSPIRE-HEP request timed out");
        throw new InspireHepError(`INSPIRE-HEP request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchLiterature(query, limit = 5) {
    const q = query.trim();
    if (q === "")
        throw new InspireHepError("query must not be empty");
    const size = Math.min(25, Math.max(1, limit));
    const body = await get(`${API}/literature?q=${encodeURIComponent(q)}&size=${size}&sort=mostrecent`);
    const items = rows(at(body, "hits.hits"));
    if (items.length === 0)
        return `INSPIRE-HEP found nothing for "${q}".`;
    const total = val(at(body, "hits.total"));
    const lines = items.map((r, i) => {
        const title = val(at(r, "metadata.titles"));
        const arxiv = val(at(r, "metadata.arxiv_eprints"));
        return `${i + 1}. ${title}${arxiv === "" ? "" : ` — arXiv:${arxiv}`}`;
    });
    return [`INSPIRE-HEP "${q}" — ${total} total, ${items.length} shown`, "", ...lines].join("\n");
}
