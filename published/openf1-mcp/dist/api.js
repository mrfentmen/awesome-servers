/**
 * OpenF1 — Formula 1 live timing data: drivers, sessions and lap times. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.openf1.org.
 */
const API = "https://api.openf1.org/v1";
export class OpenF1Error extends Error {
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
            headers: { "user-agent": "openf1-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new OpenF1Error(`OpenF1 returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof OpenF1Error)
            throw e;
        if (e.name === "AbortError")
            throw new OpenF1Error("OpenF1 request timed out");
        throw new OpenF1Error(`OpenF1 request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function sessionDrivers() {
    const body = await get(`${API}/drivers?session_key=latest`);
    const items = rows(body);
    if (items.length === 0)
        throw new OpenF1Error("OpenF1 returned no drivers");
    const lines = items.map((r) => `#${val(at(r, "driver_number"))} ${val(at(r, "full_name"))} — ${val(at(r, "team_name"))} (${val(at(r, "country_code"))})`);
    return [`OpenF1 latest session — ${items.length} drivers`, "", ...lines].join("\n");
}
