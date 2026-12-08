/**
 * Apacta client. Project and time-tracking API for the building trades.
 * Base and paths are taken from Apacta's published OpenAPI spec — no guessing.
 *
 * Auth is a single header, `X-Auth-Token`, from APACTA_API_TOKEN.
 */
const BASE = "https://app.apacta.com/api/v1";
export class ApactaError extends Error {
}
function token() {
    const value = process.env.APACTA_API_TOKEN;
    if (!value)
        throw new ApactaError("APACTA_API_TOKEN is not set");
    return value;
}
function asObj(v) {
    return typeof v === "object" && v !== null ? v : {};
}
function asRows(payload) {
    if (Array.isArray(payload))
        return payload.map(asObj);
    const o = asObj(payload);
    for (const key of ["data", "items", "results", "records"]) {
        const v = o[key];
        if (Array.isArray(v))
            return v.map(asObj);
    }
    return [];
}
function text(v) {
    return typeof v === "string" && v.length > 0 ? v : undefined;
}
function num(v) {
    return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}
function idOf(v) {
    if (typeof v === "number")
        return String(v);
    if (typeof v === "string" && v.length > 0)
        return v;
    return undefined;
}
function query(params) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === "")
            continue;
        search.set(key, String(value));
    }
    const s = search.toString();
    return s ? `?${s}` : "";
}
async function request(path, init) {
    const res = await fetch(`${BASE}${path}`, {
        ...init,
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-Auth-Token": token(),
            ...(init?.headers ?? {}),
        },
        signal: AbortSignal.timeout(25000),
    });
    const body = await res.text();
    if (!res.ok) {
        const detail = body.replace(/\s+/g, " ").slice(0, 200);
        throw new ApactaError(`Apacta error ${res.status} for ${path}${detail ? `: ${detail}` : ""}`);
    }
    if (!body)
        return {};
    try {
        return JSON.parse(body);
    }
    catch {
        throw new ApactaError(`Apacta returned non-JSON for ${path}`);
    }
}
// ---------------------------------------------------------- row parsers
function parseActivity(v) {
    const o = asObj(v);
    return {
        id: idOf(o.id),
        name: text(o.name),
        description: text(o.description),
        company_id: idOf(o.company_id),
        project_id: idOf(o.project_id),
    };
}
function parseClockingRecord(v) {
    const o = asObj(v);
    return {
        id: idOf(o.id),
        user_id: idOf(o.user_id),
        activity_id: idOf(o.activity_id),
        start_time: text(o.start_time) ?? text(o.start),
        end_time: text(o.end_time) ?? text(o.end),
        duration: num(o.duration),
        comment: text(o.comment) ?? text(o.note),
    };
}
function parseCompany(v) {
    const o = asObj(v);
    return {
        id: idOf(o.id),
        name: text(o.name),
        city: text(o.city),
        email: text(o.email),
    };
}
function parseCity(v) {
    const o = asObj(v);
    return {
        id: idOf(o.id),
        name: text(o.name),
        zip_code: text(o.zip_code) ?? text(o.zip),
        country: text(o.country),
    };
}
// ------------------------------------------------------------- endpoints
export async function listActivities(limit, offset) {
    const payload = await request(`/activities${query({ limit, offset })}`);
    return asRows(payload).map(parseActivity);
}
export async function createActivity(body) {
    return parseActivity(await request("/activities", { method: "POST", body: JSON.stringify(body) }));
}
export async function updateActivity(activityId, body) {
    return parseActivity(await request(`/activities/${encodeURIComponent(activityId)}`, {
        method: "PUT",
        body: JSON.stringify(body),
    }));
}
export async function deleteActivity(activityId) {
    await request(`/activities/${encodeURIComponent(activityId)}`, { method: "DELETE" });
}
export async function listClockingRecords(limit, offset) {
    const payload = await request(`/clocking_records${query({ limit, offset })}`);
    return asRows(payload).map(parseClockingRecord);
}
export async function getClockingRecord(clockingRecordId) {
    return parseClockingRecord(await request(`/clocking_records/${encodeURIComponent(clockingRecordId)}`));
}
export async function createClockingRecord(body) {
    return parseClockingRecord(await request("/clocking_records", { method: "POST", body: JSON.stringify(body) }));
}
export async function updateClockingRecord(clockingRecordId, body) {
    return parseClockingRecord(await request(`/clocking_records/${encodeURIComponent(clockingRecordId)}`, {
        method: "PUT",
        body: JSON.stringify(body),
    }));
}
export async function deleteClockingRecord(clockingRecordId) {
    await request(`/clocking_records/${encodeURIComponent(clockingRecordId)}`, { method: "DELETE" });
}
export async function clockOut() {
    return parseClockingRecord(await request("/clocking_records/checkout", { method: "POST", body: "{}" }));
}
export async function listCompanies() {
    const payload = await request("/companies");
    return asRows(payload).map(parseCompany);
}
export async function getCompany(companyId) {
    return parseCompany(await request(`/companies/${encodeURIComponent(companyId)}`));
}
export async function listCities() {
    const payload = await request("/cities");
    return asRows(payload).map(parseCity);
}
export async function getCity(cityId) {
    return parseCity(await request(`/cities/${encodeURIComponent(cityId)}`));
}
// ----------------------------------------------------------- formatters
export function formatDuration(ms) {
    if (ms === undefined)
        return "not recorded";
    const totalMinutes = Math.round(ms / 60000);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
export function formatActivity(a, index) {
    const head = `${index !== undefined ? `${index + 1}. ` : ""}${a.name ?? "Unnamed activity"}${a.id ? ` (id ${a.id})` : ""}`;
    const bits = [
        a.company_id ? `company ${a.company_id}` : "",
        a.project_id ? `project ${a.project_id}` : "",
    ].filter(Boolean);
    return [head, a.description, bits.join(" · ")].filter(Boolean).join("\n");
}
export function formatClockingRecord(r, index) {
    const head = `${index !== undefined ? `${index + 1}. ` : ""}${r.start_time ?? "no start"} → ${r.end_time ?? "still running"}`;
    const bits = [
        r.id ? `id ${r.id}` : "",
        r.user_id ? `user ${r.user_id}` : "",
        r.activity_id ? `activity ${r.activity_id}` : "",
        formatDuration(r.duration),
    ].filter(Boolean);
    return [head, bits.join(" · "), r.comment].filter(Boolean).join("\n");
}
export function formatCompany(c, index) {
    return [`${index !== undefined ? `${index + 1}. ` : ""}${c.name ?? "Unnamed company"}${c.id ? ` (id ${c.id})` : ""}`, c.city, c.email]
        .filter(Boolean)
        .join("\n");
}
export function formatCity(c, index) {
    const head = `${index !== undefined ? `${index + 1}. ` : ""}${c.name ?? "Unnamed city"}${c.id ? ` (id ${c.id})` : ""}`;
    const bits = [c.zip_code, c.country].filter(Boolean);
    return [head, bits.join(" · ")].filter(Boolean).join("\n");
}
export function formatRows(lines, empty) {
    return lines.length === 0 ? empty : lines.join("\n\n");
}
