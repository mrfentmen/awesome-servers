/**
 * Advice Slip — A random piece of advice from Advice Slip. Keyless: no signup, no API key, no environment variables.
 *
 * Verified live against api.adviceslip.com.
 */
const API = "https://api.adviceslip.com";
export class AdviceSlipError extends Error {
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
            headers: { "user-agent": "adviceslip-mcp", accept: "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new AdviceSlipError(`Advice Slip returned HTTP ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof AdviceSlipError)
            throw e;
        if (e.name === "AbortError")
            throw new AdviceSlipError("Advice Slip request timed out");
        throw new AdviceSlipError(`Advice Slip request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
export async function randomAdvice() {
    const body = await get(`${API}/advice`);
    const advice = val(at(body, "slip.advice"));
    if (advice === "")
        throw new AdviceSlipError("Advice Slip returned no advice");
    return [`"${advice}"`, "", `Slip ${val(at(body, "slip.id"))}`].join("\n");
}
