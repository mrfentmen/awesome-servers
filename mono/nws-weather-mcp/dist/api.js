/**
 * NWS Weather — Seven day forecasts for US locations from the National Weather Service. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.weather.gov.
 */
const API = "https://api.weather.gov";
export class NwsWeatherError extends Error {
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
            headers: { "user-agent": "nws-weather-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new NwsWeatherError(`NWS Weather returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof NwsWeatherError)
            throw e;
        if (e.name === "AbortError")
            throw new NwsWeatherError("NWS Weather request timed out");
        throw new NwsWeatherError(`NWS Weather request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function forecast(latitude = 39.7456, longitude = -97.0892, periods = 5) {
    const point = await get(`${API}/points/${latitude},${longitude}`);
    const url = val(at(point, "properties.forecast"));
    if (url === "")
        throw new NwsWeatherError(`no forecast office for ${latitude},${longitude}`);
    const body = await get(url);
    const items = rows(at(body, "properties.periods")).slice(0, Math.max(1, periods));
    if (items.length === 0)
        throw new NwsWeatherError("forecast returned no periods");
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "name"))}: ${val(at(r, "temperature"))} ${val(at(r, "temperatureUnit"))} — ${val(at(r, "shortForecast"))}`);
    return [`NWS forecast for ${latitude},${longitude}`, "", ...lines].join("\n");
}
