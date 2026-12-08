/**
 * Rick and Morty — Characters, locations and episodes from the Rick and Morty API. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against rickandmortyapi.com.
 */
const API = "https://rickandmortyapi.com/api";
export class RickAndMortyError extends Error {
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
            headers: { "user-agent": "rick-and-morty-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new RickAndMortyError(`Rick and Morty returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof RickAndMortyError)
            throw e;
        if (e.name === "AbortError")
            throw new RickAndMortyError("Rick and Morty request timed out");
        throw new RickAndMortyError(`Rick and Morty request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchCharacters(name, limit = 5) {
    const q = name.trim();
    if (q === "")
        throw new RickAndMortyError("name must not be empty");
    const size = Math.min(20, Math.max(1, limit));
    const body = await get(`${API}/character?name=${encodeURIComponent(q)}`);
    const items = rows(at(body, "results")).slice(0, size);
    if (items.length === 0)
        return `No characters match "${q}".`;
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "name"))} — ${val(at(r, "status"))} ${val(at(r, "species"))} (${val(at(r, "origin.name"))})`);
    return [`Rick and Morty characters for "${q}" — ${val(at(body, "info.count"))} found`, "", ...lines].join("\n");
}
