/**
 * Dog API — Dog breeds with temperament, lifespan and size from dogapi.dog. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against dogapi.dog.
 */
const API = "https://dogapi.dog/api/v2";
export class DogApiError extends Error {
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
            headers: { "user-agent": "dogapi-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new DogApiError(`Dog API returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof DogApiError)
            throw e;
        if (e.name === "AbortError")
            throw new DogApiError("Dog API request timed out");
        throw new DogApiError(`Dog API request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function listBreeds(limit = 10) {
    const size = Math.min(50, Math.max(1, limit));
    const body = await get(`${API}/breeds?page[size]=${size}`);
    const items = rows(at(body, "data"));
    if (items.length === 0)
        throw new DogApiError("Dog API returned no breeds");
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "attributes.name"))} — ${val(at(r, "attributes.life.min"))}-${val(at(r, "attributes.life.max"))} years`);
    return [`Dog breeds — ${items.length} shown`, "", ...lines].join("\n");
}
