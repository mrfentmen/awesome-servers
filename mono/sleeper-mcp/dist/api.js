/**
 * Sleeper — Current NFL season state from the Sleeper fantasy football API. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.sleeper.app.
 */
const API = "https://api.sleeper.app/v1";
export class SleeperError extends Error {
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
            headers: { "user-agent": "sleeper-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new SleeperError(`Sleeper returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof SleeperError)
            throw e;
        if (e.name === "AbortError")
            throw new SleeperError("Sleeper request timed out");
        throw new SleeperError(`Sleeper request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function leagueState() {
    const body = await get(`${API}/state/nfl`);
    return [
        `NFL ${val(at(body, "season"))} — ${val(at(body, "season_type"))}`.trim(),
        "",
        `Week: ${val(at(body, "week"))}`,
        `Leg: ${val(at(body, "leg"))}`,
        `Previous season: ${val(at(body, "previous_season"))}`,
        `League season: ${val(at(body, "league_season"))}`,
    ].join("\n");
}
