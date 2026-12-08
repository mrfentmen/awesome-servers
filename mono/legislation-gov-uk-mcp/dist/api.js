/**
 * legislation.gov.uk — Fetch UK Acts of Parliament as plain text. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against www.legislation.gov.uk.
 */
const API = "https://www.legislation.gov.uk";
export class LegislationError extends Error {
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
            headers: { "user-agent": "legislation-gov-uk-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new LegislationError(`legislation.gov.uk returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof LegislationError)
            throw e;
        if (e.name === "AbortError")
            throw new LegislationError("legislation.gov.uk request timed out");
        throw new LegislationError(`legislation.gov.uk request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
async function getText(url, timeoutMs = 30000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": "legislation-gov-uk-mcp", accept: "*/*" } });
        if (!res.ok)
            throw new LegislationError(`legislation.gov.uk returned HTTP ${res.status}`);
        return await res.text();
    }
    catch (e) {
        if (e instanceof LegislationError)
            throw e;
        if (e.name === "AbortError")
            throw new LegislationError("legislation.gov.uk request timed out");
        throw new LegislationError(`legislation.gov.uk request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function act(kind = "ukpga", year = 2018, number = 12) {
    const type = kind.trim().toLowerCase();
    if (!/^[a-z]{2,6}$/.test(type))
        throw new LegislationError("kind must be a short act type such as ukpga");
    const xml = await getText(`${API}/${type}/${year}/${number}/data.xml`);
    const plain = xml.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
    if (plain === "")
        throw new LegislationError(`no text found for ${type}/${year}/${number}`);
    const head = `${type.toUpperCase()} ${year} chapter ${number}`;
    return [head, "", plain.slice(0, 1500) + (plain.length > 1500 ? " …" : "")].join("\n");
}
