/**
 * Open-Meteo Geocoding — Turn a place name into coordinates with the Open-Meteo geocoder. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against geocoding-api.open-meteo.com.
 */
const API = "https://geocoding-api.open-meteo.com/v1";
export class OpenMeteoGeocodingError extends Error {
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
            headers: { "user-agent": "open-meteo-geocoding-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new OpenMeteoGeocodingError(`Open-Meteo Geocoding returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof OpenMeteoGeocodingError)
            throw e;
        if (e.name === "AbortError")
            throw new OpenMeteoGeocodingError("Open-Meteo Geocoding request timed out");
        throw new OpenMeteoGeocodingError(`Open-Meteo Geocoding request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchPlaces(name, count = 5) {
    const q = name.trim();
    if (q === "")
        throw new OpenMeteoGeocodingError("name must not be empty");
    const size = Math.min(20, Math.max(1, count));
    const body = await get(`${API}/search?name=${encodeURIComponent(q)}&count=${size}&language=en&format=json`);
    const items = rows(at(body, "results"));
    if (items.length === 0)
        return `Open-Meteo found no place called "${q}".`;
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "name"))}, ${val(at(r, "country"))} — ${val(at(r, "latitude"))}, ${val(at(r, "longitude"))} (${val(at(r, "timezone"))})`);
    return [`Open-Meteo places for "${q}" — ${items.length} shown`, "", ...lines].join("\n");
}
