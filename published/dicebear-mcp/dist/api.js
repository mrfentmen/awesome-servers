/**
 * DiceBear — Generate avatar images from any seed with DiceBear styles. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.dicebear.com.
 */
const API = "https://api.dicebear.com/9.x";
export class DiceBearError extends Error {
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
            headers: { "user-agent": "dicebear-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new DiceBearError(`DiceBear returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof DiceBearError)
            throw e;
        if (e.name === "AbortError")
            throw new DiceBearError("DiceBear request timed out");
        throw new DiceBearError(`DiceBear request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function generateAvatar(style = "avataaars", seed = "codebuff") {
    const look = style.trim().toLowerCase();
    const s = seed.trim();
    if (look === "" || s === "")
        throw new DiceBearError("style and seed must not be empty");
    const url = `${API}/${encodeURIComponent(look)}/svg?seed=${encodeURIComponent(s)}`;
    const body = await get(`${API}/${encodeURIComponent(look)}/json?seed=${encodeURIComponent(s)}`);
    const svg = val(at(body, "svg"));
    if (svg === "")
        return `DiceBear has no style called "${look}". Try avataaars, bottts or pixel-art.`;
    return [
        `DiceBear avatar (${look})`,
        "",
        `Seed: ${s}`,
        `Image: ${url}`,
        `SVG size: ${svg.length} bytes`,
        "",
        svg.slice(0, 120),
    ].join("\n");
}
