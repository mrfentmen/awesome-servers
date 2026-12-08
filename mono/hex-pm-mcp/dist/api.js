/**
 * Hex — Erlang and Elixir package metadata from hex.pm. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against hex.pm.
 */
const API = "https://hex.pm/api";
export class HexPmError extends Error {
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
            headers: { "user-agent": "hex-pm-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new HexPmError(`Hex returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof HexPmError)
            throw e;
        if (e.name === "AbortError")
            throw new HexPmError("Hex request timed out");
        throw new HexPmError(`Hex request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function packageInfo(name) {
    const pkg = name.trim().toLowerCase();
    if (pkg === "")
        throw new HexPmError("name must not be empty");
    const body = await get(`${API}/packages/${encodeURIComponent(pkg)}`);
    const downloads = at(body, "downloads.all");
    return [
        `${val(at(body, "name"))} ${val(at(body, "latest_version"))}`.trim(),
        "",
        `Downloads: ${typeof downloads === "number" ? downloads.toLocaleString("en-US") : "n/a"}`,
        `Licence: ${val(at(body, "meta.licenses"))}`,
        `Links: ${Object.keys(at(body, "meta.links") ?? {}).join(", ") || "none"}`,
        "",
        val(at(body, "meta.description")),
    ].join("\n");
}
