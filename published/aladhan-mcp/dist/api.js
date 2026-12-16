/**
 * AlAdhan — Daily Islamic prayer times for any city from the AlAdhan API. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.aladhan.com.
 */
const API = "https://api.aladhan.com/v1";
export class AlAdhanError extends Error {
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
            headers: { "user-agent": "aladhan-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new AlAdhanError(`AlAdhan returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof AlAdhanError)
            throw e;
        if (e.name === "AbortError")
            throw new AlAdhanError("AlAdhan request timed out");
        throw new AlAdhanError(`AlAdhan request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function prayerTimes(city = "London", country = "UK", method = 2) {
    const c = city.trim();
    if (c === "")
        throw new AlAdhanError("city must not be empty");
    const url = `${API}/timingsByCity?city=${encodeURIComponent(c)}&country=${encodeURIComponent(country.trim())}&method=${method}`;
    const body = await get(url);
    const timings = at(body, "data.timings");
    if (!timings)
        return `AlAdhan has no timings for ${c}.`;
    const keys = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
    const lines = keys.map((k) => `${k}: ${val(at(timings, k))}`);
    return [
        `Prayer times for ${c} — ${val(at(body, "data.date.readable"))}`,
        "",
        ...lines,
        "",
        `Method: ${method} (${val(at(body, "data.meta.method.name"))})`,
        `Timezone: ${val(at(body, "data.meta.timezone"))}`,
    ].join("\n");
}
