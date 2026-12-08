/**
 * Nager.Date — public holidays for around 100 countries. Keyless, no signup.
 *
 * Endpoints used (all verified live): /AvailableCountries,
 * /PublicHolidays/{year}/{countryCode}, /NextPublicHolidays/{countryCode}.
 * An unknown country answers 404 with `{"title":"Unknown country code"}`, which
 * is turned into a plain message.
 */
const API = "https://date.nager.at/api/v3";
export class NagerError extends Error {
}
async function get(path, timeoutMs = 25000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(`${API}${path}`, {
            signal: ctrl.signal,
            headers: { "user-agent": "nager-date-mcp", accept: "application/json" },
        });
        if (res.status === 404)
            throw new NagerError("Nager.Date has no holiday data for that country or year");
        if (!res.ok)
            throw new NagerError(`Nager.Date responded ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof NagerError)
            throw e;
        if (e.name === "AbortError")
            throw new NagerError("Nager.Date request timed out");
        throw new NagerError(`Nager.Date request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
function countryCode(input) {
    const v = input.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(v))
        throw new NagerError(`"${input}" is not a two-letter country code, e.g. "US" or "FR"`);
    return v;
}
function render(list, title) {
    const rows = list.map((h) => {
        const types = (h.types ?? []).join("/");
        const scope = h.global === false ? (h.counties && h.counties.length > 0 ? ` · ${h.counties.join(", ")}` : " · regional") : "";
        const label = h.name ?? h.localName ?? "(unnamed)";
        const local = h.localName && h.localName !== label ? ` (${h.localName})` : "";
        return `   ${h.date ?? "????-??-??"}  ${label}${local}${types ? ` [${types}]` : ""}${scope}`;
    });
    return [`${title} — ${list.length}`, "", ...rows].join("\n");
}
export async function countries() {
    const list = await get("/AvailableCountries");
    if (!Array.isArray(list) || list.length === 0)
        throw new NagerError("Nager.Date returned no countries");
    return [
        `${list.length} countries with public holiday data`,
        "",
        ...list.map((c) => `   ${c.countryCode ?? "??"}  ${c.name ?? ""}`.trimEnd()),
    ].join("\n");
}
export async function holidays(country, year) {
    const code = countryCode(country);
    const y = Number.isInteger(year) && year >= 1900 && year <= 2200 ? year : new Date().getFullYear();
    const list = await get(`/PublicHolidays/${y}/${code}`);
    if (!Array.isArray(list) || list.length === 0)
        return `No public holidays listed for ${code} in ${y}.`;
    return render(list, `Public holidays in ${code}, ${y}`);
}
export async function next(country) {
    const code = countryCode(country);
    const list = await get(`/NextPublicHolidays/${code}`);
    if (!Array.isArray(list) || list.length === 0)
        return `Nager.Date lists no upcoming holidays for ${code}.`;
    return render(list, `Upcoming public holidays in ${code}`);
}
