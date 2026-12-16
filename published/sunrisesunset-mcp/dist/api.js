/**
 * SunriseSunset — Sunrise, sunset, dawn, dusk and daylight length for any place and date. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.sunrisesunset.io.
 */
const API = "https://api.sunrisesunset.io";
export class SunriseSunsetError extends Error {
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
            headers: { "user-agent": "sunrisesunset-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new SunriseSunsetError(`SunriseSunset returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof SunriseSunsetError)
            throw e;
        if (e.name === "AbortError")
            throw new SunriseSunsetError("SunriseSunset request timed out");
        throw new SunriseSunsetError(`SunriseSunset request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function times(lat = 51.5072, lng = -0.1276, date = "") {
    const day = date.trim();
    if (day !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(day))
        throw new SunriseSunsetError("date must be YYYY-MM-DD or empty");
    const suffix = day === "" ? "" : `&date=${day}`;
    const body = await get(`${API}/json?lat=${lat}&lng=${lng}${suffix}`);
    const r = at(body, "results");
    if (!r)
        throw new SunriseSunsetError("no sun times returned for those coordinates");
    const fields = [
        ["Sunrise", "sunrise"], ["Sunset", "sunset"], ["Dawn", "dawn"], ["Dusk", "dusk"],
        ["Solar noon", "solar_noon"], ["Day length", "day_length"],
    ];
    return [
        `${val(at(body, "results.date"))} at ${lat}, ${lng}`,
        "",
        ...fields.map(([label, key]) => `${label}: ${val(at(r, key))}`),
        `Timezone: ${val(at(r, "timezone"))}`,
    ].join("\n");
}
