/**
 * UN Comtrade — International trade values between countries, from UN Comtrade. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against comtradeapi.un.org.
 */
const API = "https://comtradeapi.un.org/public/v1/preview";
export class ComtradeError extends Error {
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
            headers: { "user-agent": "comtrade-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new ComtradeError(`UN Comtrade returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof ComtradeError)
            throw e;
        if (e.name === "AbortError")
            throw new ComtradeError("UN Comtrade request timed out");
        throw new ComtradeError(`UN Comtrade request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function trade(reporter = 842, period = 2022) {
    const body = await get(`${API}/C/A/HS?reporterCode=${reporter}&period=${period}&partnerCode=0&cmdCode=TOTAL`);
    const items = rows(at(body, "data"));
    if (items.length === 0)
        return `UN Comtrade has no records for reporter ${reporter} in ${period}.`;
    const lines = items.map((r, i) => {
        const flow = val(at(r, "flowDesc")) || val(at(r, "flowCode"));
        const value = at(r, "primaryValue");
        const money = typeof value === "number" ? value.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "n/a";
        return `${i + 1}. ${flow} — ${money} USD`;
    });
    return [`Reporter ${reporter}, ${period} — world partner totals`, "", ...lines].join("\n");
}
