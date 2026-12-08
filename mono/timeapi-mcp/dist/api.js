/**
 * TimeAPI — Current time and date in any IANA timezone. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against timeapi.io.
 */
const API = "https://timeapi.io/api";
export class TimeApiError extends Error {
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
            headers: { "user-agent": "timeapi-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new TimeApiError(`TimeAPI returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof TimeApiError)
            throw e;
        if (e.name === "AbortError")
            throw new TimeApiError("TimeAPI request timed out");
        throw new TimeApiError(`TimeAPI request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function currentTime(timezone = "Europe/London") {
    const zone = timezone.trim();
    if (!zone.includes("/"))
        throw new TimeApiError("timezone must be an IANA name, e.g. Europe/London");
    const body = await get(`${API}/Time/current/zone?timeZone=${encodeURIComponent(zone)}`);
    const pad = (v) => val(v).padStart(2, "0");
    return [
        `${zone} — ${val(at(body, "dayOfWeek"))}`,
        "",
        `Date: ${val(at(body, "year"))}-${pad(at(body, "month"))}-${pad(at(body, "day"))}`,
        `Time: ${pad(at(body, "hour"))}:${pad(at(body, "minute"))}:${pad(at(body, "seconds"))}`,
        `DST: ${val(at(body, "dstActive")) === "true" ? "yes" : "no"}`,
    ].join("\n");
}
