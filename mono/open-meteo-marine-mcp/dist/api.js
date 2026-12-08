/**
 * Open-Meteo Marine — Wave height, period and sea temperature from the Open-Meteo marine API. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against marine-api.open-meteo.com.
 */
const API = "https://marine-api.open-meteo.com/v1";
export class OpenMeteoMarineError extends Error {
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
            headers: { "user-agent": "open-meteo-marine-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new OpenMeteoMarineError(`Open-Meteo Marine returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof OpenMeteoMarineError)
            throw e;
        if (e.name === "AbortError")
            throw new OpenMeteoMarineError("Open-Meteo Marine request timed out");
        throw new OpenMeteoMarineError(`Open-Meteo Marine request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function marineConditions(latitude = 54, longitude = 10) {
    const query = `?latitude=${latitude}&longitude=${longitude}&current=wave_height,wave_direction,wave_period,sea_surface_temperature&timezone=UTC`;
    const body = await get(`${API}/marine${query}`);
    const current = at(body, "current");
    if (!current)
        throw new OpenMeteoMarineError("no marine data for these coordinates");
    return [
        `Sea conditions at ${latitude},${longitude}`,
        "",
        `Wave height: ${val(at(current, "wave_height"))} m`,
        `Wave period: ${val(at(current, "wave_period"))} s`,
        `Wave direction: ${val(at(current, "wave_direction"))} deg`,
        `Sea temperature: ${val(at(current, "sea_surface_temperature"))} C`,
        `Time: ${val(at(current, "time"))} UTC`,
    ].join("\n");
}
