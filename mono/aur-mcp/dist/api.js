/**
 * Arch User Repository — Search Arch Linux AUR packages, versions and vote counts. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against aur.archlinux.org.
 */
const API = "https://aur.archlinux.org/rpc/v5";
export class AurError extends Error {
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
            headers: { "user-agent": "aur-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new AurError(`Arch User Repository returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof AurError)
            throw e;
        if (e.name === "AbortError")
            throw new AurError("Arch User Repository request timed out");
        throw new AurError(`Arch User Repository request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function searchPackages(query, limit = 10) {
    const q = query.trim();
    if (q === "")
        throw new AurError("query must not be empty");
    const size = Math.min(50, Math.max(1, limit));
    const body = await get(`${API}/search/${encodeURIComponent(q)}?by=name-desc`);
    const items = rows(at(body, "results")).slice(0, size);
    if (items.length === 0)
        return `The AUR has no packages matching "${q}".`;
    const total = val(at(body, "resultcount"));
    const lines = items.map((r, i) => `${i + 1}. ${val(at(r, "Name"))} ${val(at(r, "Version"))} — ${val(at(r, "Description")).slice(0, 80)} (${val(at(r, "NumVotes"))} votes)`);
    return [`AUR "${q}" — ${total} packages, ${items.length} shown`, "", ...lines].join("\n");
}
