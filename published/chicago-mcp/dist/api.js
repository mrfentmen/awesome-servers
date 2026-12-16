/**
 * Chicago Data — Recent crime reports from the City of Chicago open data portal. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against data.cityofchicago.org.
 */
const API = "https://data.cityofchicago.org";
export class ChicagoError extends Error {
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
            headers: { "user-agent": "chicago-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new ChicagoError(`Chicago Data returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof ChicagoError)
            throw e;
        if (e.name === "AbortError")
            throw new ChicagoError("Chicago Data request timed out");
        throw new ChicagoError(`Chicago Data request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function recentCrimes(limit = 10) {
    const size = Math.min(100, Math.max(1, limit));
    const body = await get(`${API}/resource/ijzp-q8t2.json?$limit=${size}&$order=date DESC`);
    const items = rows(body);
    if (items.length === 0)
        return "Chicago returned no crime reports.";
    const lines = items.map((r, i) => {
        const type = val(at(r, "primary_type"));
        const date = val(at(r, "date")).slice(0, 10);
        const block = val(at(r, "block"));
        return `${i + 1}. ${type} — ${date} · ${block}`;
    });
    return [`Chicago crime reports — ${items.length} most recent`, "", ...lines].join("\n");
}
