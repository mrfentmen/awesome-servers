/**
 * data.gov.uk — Search UK government open datasets on data.gov.uk. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against data.gov.uk.
 */
const API = "https://data.gov.uk/api/3/action";
export class DataGovUkError extends Error {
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
            headers: { "user-agent": "data-gov-uk-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new DataGovUkError(`data.gov.uk returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof DataGovUkError)
            throw e;
        if (e.name === "AbortError")
            throw new DataGovUkError("data.gov.uk request timed out");
        throw new DataGovUkError(`data.gov.uk request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchDatasets(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new DataGovUkError("query must not be empty");
    const size = Math.min(50, Math.max(1, limit));
    const body = await get(`${API}/package_search?q=${encodeURIComponent(q)}&rows=${size}`);
    const items = rows(at(body, "result.results"));
    if (items.length === 0)
        return `data.gov.uk found nothing for "${q}".`;
    const total = val(at(body, "result.count"));
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "title"))} — ${val(at(r, "organization.title"))} (updated ${val(at(r, "metadata_modified")).slice(0, 10)})`);
    return [`data.gov.uk "${q}" — ${total} datasets, ${items.length} shown`, "", ...lines].join("\n");
}
