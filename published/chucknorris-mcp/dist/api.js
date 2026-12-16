/**
 * Chuck Norris — Random Chuck Norris jokes from the public joke API. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.chucknorris.io.
 */
const API = "https://api.chucknorris.io";
export class ChuckNorrisError extends Error {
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
            headers: { "user-agent": "chucknorris-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new ChuckNorrisError(`Chuck Norris returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof ChuckNorrisError)
            throw e;
        if (e.name === "AbortError")
            throw new ChuckNorrisError("Chuck Norris request timed out");
        throw new ChuckNorrisError(`Chuck Norris request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function randomJoke(category = "") {
    const cat = category.trim().toLowerCase();
    const url = cat === "" ? `${API}/jokes/random` : `${API}/jokes/random?category=${encodeURIComponent(cat)}`;
    const body = await get(url);
    const joke = val(at(body, "value"));
    if (joke === "")
        throw new ChuckNorrisError(`no joke found${cat === "" ? "" : ` for category "${cat}"`}`);
    return [`"${joke}"`, "", `id: ${val(at(body, "id"))}`].join("\n");
}
export async function categories() {
    const body = await get(`${API}/jokes/categories`);
    const names = rows(body).map((c) => val(c)).filter((c) => c !== "");
    if (names.length === 0)
        throw new ChuckNorrisError("no categories returned");
    return [`${names.length} joke categories`, "", names.join(", ")].join("\n");
}
