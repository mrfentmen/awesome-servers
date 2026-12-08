/**
 * VAT Comply — Foreign exchange rates and EU VAT rates from VAT Comply. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.vatcomply.com.
 */
const API = "https://api.vatcomply.com";
export class VatComplyError extends Error {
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
            headers: { "user-agent": "vatcomply-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new VatComplyError(`VAT Comply returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof VatComplyError)
            throw e;
        if (e.name === "AbortError")
            throw new VatComplyError("VAT Comply request timed out");
        throw new VatComplyError(`VAT Comply request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function exchangeRates(base = "USD") {
    const code = base.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code))
        throw new VatComplyError("base must be a three letter currency code");
    const body = await get(`${API}/rates?base=${encodeURIComponent(code)}`);
    const rates = at(body, "rates");
    if (!rates || typeof rates !== "object")
        throw new VatComplyError("VAT Comply returned no rates");
    const entries = Object.entries(rates).slice(0, 12);
    const lines = entries.map(([c, v]) => `1 ${code} = ${val(v)} ${c}`);
    return [`VAT Comply rates for ${code} — ${val(at(body, "date"))}`, "", ...lines].join("\n");
}
export async function vatRates() {
    const body = await get(`${API}/vat_rates`);
    const items = rows(body);
    if (items.length === 0)
        throw new VatComplyError("VAT Comply returned no VAT rates");
    const lines = items.map((r) => `${val(at(r, "country_name"))}: ${val(at(r, "rates.standard"))}% standard`);
    return [`EU VAT rates — ${items.length} countries`, "", ...lines.slice(0, 15)].join("\n");
}
