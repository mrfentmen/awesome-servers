/**
 * Art Institute of Chicago — Artworks from the Art Institute of Chicago public collection API. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.artic.edu.
 */
const API = "https://api.artic.edu/api/v1";
export class ArtInstituteError extends Error {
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
            headers: { "user-agent": "art-institute-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new ArtInstituteError(`Art Institute of Chicago returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof ArtInstituteError)
            throw e;
        if (e.name === "AbortError")
            throw new ArtInstituteError("Art Institute of Chicago request timed out");
        throw new ArtInstituteError(`Art Institute of Chicago request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchArtworks(query, limit = 5) {
    const q = query.trim();
    if (q === "")
        throw new ArtInstituteError("query must not be empty");
    const size = Math.min(25, Math.max(1, limit));
    const fields = "id,title,artist_display,date_display,medium_display";
    const body = await get(`${API}/artworks/search?q=${encodeURIComponent(q)}&limit=${size}&fields=${fields}`);
    const items = rows(at(body, "data"));
    if (items.length === 0)
        return `The Art Institute has nothing for "${q}".`;
    const total = val(at(body, "pagination.total"));
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "title"))} — ${val(at(r, "artist_display")).split("\n")[0]} (${val(at(r, "date_display"))})`);
    return [`Art Institute of Chicago "${q}" — ${total} works, ${items.length} shown`, "", ...lines].join("\n");
}
