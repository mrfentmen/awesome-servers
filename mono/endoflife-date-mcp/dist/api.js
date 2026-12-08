/**
 * endoflife.date — Support and end of life dates for languages, frameworks and databases. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against endoflife.date.
 */
const API = "https://endoflife.date/api";
export class EndOfLifeDateError extends Error {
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
            headers: { "user-agent": "endoflife-date-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new EndOfLifeDateError(`endoflife.date returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof EndOfLifeDateError)
            throw e;
        if (e.name === "AbortError")
            throw new EndOfLifeDateError("endoflife.date request timed out");
        throw new EndOfLifeDateError(`endoflife.date request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function getProduct(product) {
    const name = product.trim().toLowerCase();
    if (name === "")
        throw new EndOfLifeDateError("product must not be empty");
    const body = await get(`${API}/${encodeURIComponent(name)}.json`);
    const cycles = rows(body);
    if (cycles.length === 0)
        return `endoflife.date has no product called "${name}".`;
    const lines = cycles.slice(0, 10).map((c) => {
        const raw = at(c, "eol");
        const eol = val(raw);
        const state = raw === false || eol === "false" || eol === "" ? "supported" : `EOL ${eol}`;
        return `${val(at(c, "cycle"))}: released ${val(at(c, "releaseDate"))}, latest ${val(at(c, "latest"))} — ${state}`;
    });
    return [`endoflife.date ${name} — ${cycles.length} cycles`, "", ...lines].join("\n");
}
