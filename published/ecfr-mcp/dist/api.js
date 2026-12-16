/**
 * eCFR — US Code of Federal Regulations titles and their latest amendments. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against www.ecfr.gov.
 */
const API = "https://www.ecfr.gov/api/versioner/v1";
export class EcfrError extends Error {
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
            headers: { "user-agent": "ecfr-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new EcfrError(`eCFR returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof EcfrError)
            throw e;
        if (e.name === "AbortError")
            throw new EcfrError("eCFR request timed out");
        throw new EcfrError(`eCFR request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function listTitles(limit = 15) {
    const size = Math.min(50, Math.max(1, limit));
    const body = await get(`${API}/titles.json`);
    const items = rows(at(body, "titles")).slice(0, size);
    if (items.length === 0)
        throw new EcfrError("eCFR returned no titles");
    const lines = items.map((r, i) => `${i + 1}. Title ${val(at(r, "number"))} — ${val(at(r, "name"))} (amended ${val(at(r, "latest_amended_on"))})`);
    return [`eCFR titles — ${rows(at(body, "titles")).length} total`, "", ...lines].join("\n");
}
