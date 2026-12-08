/**
 * NOAA Space Weather — Planetary K-index and solar wind readings from NOAA SWPC. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against services.swpc.noaa.gov.
 */
const API = "https://services.swpc.noaa.gov";
export class NoaaSpaceWeatherError extends Error {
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
            headers: { "user-agent": "noaa-space-weather-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new NoaaSpaceWeatherError(`NOAA Space Weather returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof NoaaSpaceWeatherError)
            throw e;
        if (e.name === "AbortError")
            throw new NoaaSpaceWeatherError("NOAA Space Weather request timed out");
        throw new NoaaSpaceWeatherError(`NOAA Space Weather request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function kpIndex() {
    const body = await get(`${API}/json/planetary_k_index_1m.json`);
    const items = rows(body);
    if (items.length === 0)
        throw new NoaaSpaceWeatherError("NOAA returned no Kp readings");
    const latest = items[items.length - 1];
    const kp = Number(val(at(latest, "kp_index")));
    const storm = Number.isFinite(kp) && kp >= 5 ? "geomagnetic storm" : "below storm level";
    const lines = items.slice(-5).map((r) => `${val(at(r, "time_tag"))} — Kp ${val(at(r, "kp_index"))}`);
    return [`NOAA Kp index — latest ${val(at(latest, "kp_index"))} (${storm})`, "", ...lines].join("\n");
}
