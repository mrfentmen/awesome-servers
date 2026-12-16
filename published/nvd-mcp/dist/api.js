/**
 * NVD — Search the NIST National Vulnerability Database for CVEs. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against services.nvd.nist.gov.
 */
const API = "https://services.nvd.nist.gov/rest/json";
export class NvdError extends Error {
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
            headers: { "user-agent": "nvd-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new NvdError(`NVD returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof NvdError)
            throw e;
        if (e.name === "AbortError")
            throw new NvdError("NVD request timed out");
        throw new NvdError(`NVD request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchCves(keyword = "", severity = "", limit = 5) {
    const size = Math.min(20, Math.max(1, limit));
    const parts = [`resultsPerPage=${size}`];
    if (keyword.trim() !== "")
        parts.push(`keywordSearch=${encodeURIComponent(keyword.trim())}`);
    if (severity !== "")
        parts.push(`cvssV3Severity=${severity}`);
    const body = await get(`${API}/cves/2.0?${parts.join("&")}`);
    const items = rows(at(body, "vulnerabilities"));
    if (items.length === 0)
        return "NVD returned no CVEs for that query.";
    const lines = items.map((r, i) => {
        const desc = val(at(r, "cve.descriptions"));
        return `${i + 1}. ${val(at(r, "cve.id"))} — ${desc.slice(0, 110)}`;
    });
    const total = val(at(body, "totalResults"));
    return [`NVD CVEs — ${total} total, ${items.length} shown`, "", ...lines].join("\n");
}
