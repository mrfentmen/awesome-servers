/**
 * UK Police Data — Street level crime reports for England, Wales and Northern Ireland. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against data.police.uk.
 */
const API = "https://data.police.uk/api";
export class UkPoliceError extends Error {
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
            headers: { "user-agent": "uk-police-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new UkPoliceError(`UK Police Data returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof UkPoliceError)
            throw e;
        if (e.name === "AbortError")
            throw new UkPoliceError("UK Police Data request timed out");
        throw new UkPoliceError(`UK Police Data request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function crimesNear(latitude = 52.629729, longitude = -1.131592, date = "2024-01") {
    if (!/^\d{4}-\d{2}$/.test(date))
        throw new UkPoliceError("date must be YYYY-MM");
    const body = await get(`${API}/crimes-at-location?lat=${latitude}&lng=${longitude}&date=${date}`);
    const items = rows(body);
    if (items.length === 0)
        return `No crimes recorded near ${latitude},${longitude} in ${date}.`;
    const counts = new Map();
    for (const r of items) {
        const cat = val(at(r, "category")) || "other";
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    const lines = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([cat, n]) => `${cat}: ${n}`);
    return [`UK police crimes near ${latitude},${longitude} in ${date} — ${items.length} reports`, "", ...lines].join("\n");
}
