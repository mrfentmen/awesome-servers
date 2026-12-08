/**
 * Open Notify — Where the International Space Station is right now. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.open-notify.org.
 */
const API = "http://api.open-notify.org";
export class OpenNotifyError extends Error {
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
            headers: { "user-agent": "open-notify-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new OpenNotifyError(`Open Notify returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof OpenNotifyError)
            throw e;
        if (e.name === "AbortError")
            throw new OpenNotifyError("Open Notify request timed out");
        throw new OpenNotifyError(`Open Notify request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function issNow() {
    const body = await get(`${API}/iss-now.json`);
    const lat = val(at(body, "iss_position.latitude"));
    const lon = val(at(body, "iss_position.longitude"));
    const ts = at(body, "timestamp");
    const when = typeof ts === "number" ? new Date(ts * 1000).toISOString() : "";
    return [`ISS is at ${lat}, ${lon}`, "", when === "" ? "" : `Measured: ${when}`, "Open the map: https://open-notify.org/Open-Notify-API/ISS-Location-Now/"].filter((l) => l !== "").join("\n");
}
export async function peopleInSpace() {
    const body = await get(`${API}/astros.json`);
    const people = rows(at(body, "people"));
    const lines = people.map((p, i) => `${i + 1}. ${val(at(p, "name"))} — ${val(at(p, "craft"))}`);
    return [`${val(at(body, "number"))} people in space`, "", ...lines].join("\n");
}
