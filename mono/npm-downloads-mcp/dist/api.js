/**
 * npm Downloads — Weekly download counts for any npm package. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.npmjs.org.
 */
const API = "https://api.npmjs.org/downloads";
export class NpmDownloadsError extends Error {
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
            headers: { "user-agent": "npm-downloads-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new NpmDownloadsError(`npm Downloads returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof NpmDownloadsError)
            throw e;
        if (e.name === "AbortError")
            throw new NpmDownloadsError("npm Downloads request timed out");
        throw new NpmDownloadsError(`npm Downloads request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function weeklyDownloads(packageName) {
    const pkg = packageName.trim();
    if (pkg === "")
        throw new NpmDownloadsError("package name must not be empty");
    const body = await get(`${API}/point/last-week/${encodeURIComponent(pkg)}`);
    const count = at(body, "downloads");
    if (count === undefined)
        return `npm has no download data for "${pkg}".`;
    return [
        `${val(at(body, "package"))} — last week`,
        "",
        `Downloads: ${Number(val(count)).toLocaleString("en-US")}`,
        `From: ${val(at(body, "start"))}`,
        `To: ${val(at(body, "end"))}`,
    ].join("\n");
}
