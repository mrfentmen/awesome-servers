/**
 * ExchangeRate-API — Daily exchange rates for 160+ currencies, no key needed. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against open.er-api.com.
 */
const API = "https://open.er-api.com/v6";
export class ExchangeRateError extends Error {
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
            headers: { "user-agent": "er-api-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new ExchangeRateError(`ExchangeRate-API returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof ExchangeRateError)
            throw e;
        if (e.name === "AbortError")
            throw new ExchangeRateError("ExchangeRate-API request timed out");
        throw new ExchangeRateError(`ExchangeRate-API request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function convert(base, target) {
    const from = base.trim().toUpperCase();
    const to = target.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to))
        throw new ExchangeRateError("base and target must be 3-letter currency codes");
    const body = await get(`${API}/latest/${from}`);
    if (val(at(body, "result")) !== "success")
        throw new ExchangeRateError(val(at(body, "error-type")) || "exchange rate lookup failed");
    const rate = at(body, `rates.${to}`);
    if (typeof rate !== "number")
        throw new ExchangeRateError(`ExchangeRate-API has no rate for ${to}`);
    const updated = val(at(body, "time_last_update_utc"));
    return [
        `1 ${from} = ${rate} ${to}`,
        "",
        `Currencies available: ${Object.keys(at(body, "rates") ?? {}).length}`,
        updated === "" ? "" : `Updated: ${updated}`,
        `Source: ${val(at(body, "provider"))}`,
    ]
        .filter((line) => line !== "")
        .join("\n");
}
