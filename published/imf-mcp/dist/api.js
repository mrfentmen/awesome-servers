/**
 * IMF DataMapper — IMF economic indicators such as GDP and inflation by country and year. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against www.imf.org.
 */
const API = "https://www.imf.org/external/datamapper/api/v1";
export class ImfError extends Error {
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
            headers: { "user-agent": "imf-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new ImfError(`IMF DataMapper returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof ImfError)
            throw e;
        if (e.name === "AbortError")
            throw new ImfError("IMF DataMapper request timed out");
        throw new ImfError(`IMF DataMapper request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function getIndicator(indicatorCode = "NGDPD", country = "USA") {
    const code = indicatorCode.trim().toUpperCase();
    const iso = country.trim().toUpperCase();
    if (code === "")
        throw new ImfError("indicator code must not be empty");
    const body = await get(`${API}/${encodeURIComponent(code)}`);
    const series = at(body, `values.${code}.${iso}`);
    if (!series || typeof series !== "object")
        return `The IMF has no ${code} series for ${iso}.`;
    const years = Object.keys(series).sort();
    const recent = years.slice(-5);
    const lines = recent.map((y) => `${y}: ${val(series[y])}`);
    return [`IMF ${code} for ${iso} — ${years.length} years`, "", ...lines].join("\n");
}
