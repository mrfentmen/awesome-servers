/**
 * Tranco — Tranco popularity ranking for domains, from the research grade top sites list. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against tranco-list.eu.
 */
const API = "https://tranco-list.eu/api";
export class TrancoError extends Error {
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
            headers: { "user-agent": "tranco-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new TrancoError(`Tranco returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof TrancoError)
            throw e;
        if (e.name === "AbortError")
            throw new TrancoError("Tranco request timed out");
        throw new TrancoError(`Tranco request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function domainRank(domain) {
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))
        throw new TrancoError("domain must look like example.com");
    const body = await get(`${API}/ranks/domain/${encodeURIComponent(d)}`);
    const items = rows(at(body, "ranks"));
    if (items.length === 0)
        return `Tranco has no ranking for ${d}.`;
    const lines = items.slice(0, 5).map((r) => `${val(at(r, "date"))}: rank ${val(at(r, "rank"))}`);
    return [`Tranco ranks for ${d}`, "", ...lines].join("\n");
}
