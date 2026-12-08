/**
 * RDAP — Domain registration data from RDAP, the modern replacement for WHOIS. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against rdap.org.
 */
const API = "https://rdap.org";
export class RdapError extends Error {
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
            headers: { "user-agent": "rdap-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new RdapError(`RDAP returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof RdapError)
            throw e;
        if (e.name === "AbortError")
            throw new RdapError("RDAP request timed out");
        throw new RdapError(`RDAP request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function lookupDomain(domain) {
    const d = domain.trim().toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))
        throw new RdapError("domain must look like example.com");
    const body = await get(`${API}/domain/${encodeURIComponent(d)}`);
    const events = rows(at(body, "events"));
    const find = (action) => {
        const hit = events.find((e) => val(at(e, "eventAction")) === action);
        return hit ? val(at(hit, "eventDate")).slice(0, 10) : "n/a";
    };
    const status = rows(at(body, "status")).map((s) => val(s)).filter((s) => s !== "");
    const registrar = rows(at(body, "entities")).map((e) => val(at(e, "vcardArray"))).filter((s) => s !== "");
    return [
        `${val(at(body, "ldhName")) || d}`,
        "",
        `Registered: ${find("registration")}`,
        `Expires: ${find("expiration")}`,
        `Last changed: ${find("last changed")}`,
        `Status: ${status.length === 0 ? "n/a" : status.join(", ")}`,
        `Entities: ${registrar.length}`,
    ].join("\n");
}
