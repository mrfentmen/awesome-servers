/**
 * Clever Cloud client.
 *
 * Only the paths below are used; each one comes from Clever Cloud's published
 * OpenAPI spec (api.clever-cloud.com/v2). Auth is HTTP Basic with the account
 * email and an API token.
 */
const BASE = "https://api.clever-cloud.com/v2";
export class CleverError extends Error {
}
function authHeader() {
    const email = process.env.CLOUDCLEVER_EMAIL;
    const token = process.env.CLOUDCLEVER_TOKEN;
    if (!email || !token) {
        throw new CleverError("Missing credentials: set CLOUDCLEVER_EMAIL and CLOUDCLEVER_TOKEN");
    }
    return `Basic ${Buffer.from(`${email}:${token}`).toString("base64")}`;
}
async function request(path, init = {}) {
    const res = await fetch(`${BASE}${path}`, {
        ...init,
        headers: {
            authorization: authHeader(),
            accept: "application/json",
            "content-type": "application/json",
            "user-agent": "clever-cloud-mcp/1.0",
            ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) {
        let detail = "";
        try {
            const body = (await res.json());
            detail = body.message ?? body.error ?? "";
        }
        catch {
            detail = "";
        }
        throw new CleverError(`Clever Cloud error ${res.status} for ${path}${detail ? `: ${detail}` : ""}`);
    }
    if (res.status === 204)
        return {};
    return (await res.json());
}
/** Logs are returned as plain text, not JSON. */
async function requestText(path, init = {}) {
    const res = await fetch(`${BASE}${path}`, {
        ...init,
        headers: {
            authorization: authHeader(),
            accept: "text/plain",
            "user-agent": "clever-cloud-mcp/1.0",
            ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(25000),
    });
    if (!res.ok)
        throw new CleverError(`Clever Cloud error ${res.status} for ${path}`);
    return res.text();
}
// ---------------------------------------------------------------- organisations
export async function listOrganisations() {
    const data = await request("/organisations");
    return Array.isArray(data) ? data : [];
}
export async function getOrganisation(id) {
    return request(`/organisations/${encodeURIComponent(id)}`);
}
export async function createOrganisation(input) {
    return request("/organisations", {
        method: "POST",
        body: JSON.stringify(input),
    });
}
export async function updateOrganisation(id, patch) {
    return request(`/organisations/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(patch),
    });
}
export async function deleteOrganisation(id) {
    await request(`/organisations/${encodeURIComponent(id)}`, { method: "DELETE" });
}
export async function listAddonProviders(orgId) {
    const data = await request(`/organisations/${encodeURIComponent(orgId)}/addonproviders`);
    if (Array.isArray(data))
        return data;
    return data.providers ?? [];
}
export async function getAddonProvider(orgId, providerId) {
    return request(`/organisations/${encodeURIComponent(orgId)}/addonproviders/${encodeURIComponent(providerId)}`);
}
export async function updateAddonProvider(orgId, providerId, patch) {
    return request(`/organisations/${encodeURIComponent(orgId)}/addonproviders/${encodeURIComponent(providerId)}`, { method: "PUT", body: JSON.stringify(patch) });
}
export async function deleteAddonProvider(orgId, providerId) {
    await request(`/organisations/${encodeURIComponent(orgId)}/addonproviders/${encodeURIComponent(providerId)}`, { method: "DELETE" });
}
export async function listAddonPlans(orgId, providerId) {
    const data = await request(`/organisations/${encodeURIComponent(orgId)}/addonproviders/${encodeURIComponent(providerId)}/plans`);
    if (Array.isArray(data))
        return data;
    return data.plans ?? [];
}
// ---------------------------------------------------------------- environment + logs
export async function getEnvironment(appId) {
    const data = await request(`/application/${encodeURIComponent(appId)}/environment`);
    if (Array.isArray(data))
        return data;
    return data.variables ?? [];
}
export async function setEnvironment(appId, vars) {
    const body = Object.entries(vars).map(([name, value]) => ({ name, value }));
    const data = await request(`/application/${encodeURIComponent(appId)}/environment`, { method: "PUT", body: JSON.stringify(body) });
    if (Array.isArray(data))
        return data;
    return data.variables ?? [];
}
export async function getLogs(appId, query = {}) {
    const qs = new URLSearchParams();
    if (query.since)
        qs.set("since", query.since);
    if (query.until)
        qs.set("until", query.until);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const text = await requestText(`/logs/${encodeURIComponent(appId)}${suffix}`);
    if (!query.limit)
        return text;
    const lines = text.split("\n");
    return lines.slice(Math.max(0, lines.length - query.limit)).join("\n");
}
export async function listDrains() {
    const data = await request("/logs/drains");
    if (Array.isArray(data))
        return data;
    return data.drains ?? [];
}
function unwrapDrains(data) {
    return Array.isArray(data) ? data : (data.drains ?? []);
}
export async function listAppDrains(appId) {
    return unwrapDrains(await request(`/logs/${encodeURIComponent(appId)}/drains`));
}
export async function createAppDrain(appId, url) {
    return unwrapDrains(await request(`/logs/${encodeURIComponent(appId)}/drains`, {
        method: "POST",
        body: JSON.stringify({ url }),
    }));
}
export async function deleteAppDrain(appId, idOrUrl) {
    await request(`/logs/${encodeURIComponent(appId)}/drains/${encodeURIComponent(idOrUrl)}`, { method: "DELETE" });
}
// ---------------------------------------------------------------- formatters
export function formatOrganisations(rows) {
    if (rows.length === 0)
        return "No organisations.";
    return rows
        .map((o, i) => `${i + 1}. ${o.name ?? "(unnamed)"} — id ${o.id ?? "?"}${o.description ? `\n   ${o.description}` : ""}`)
        .join("\n");
}
export function formatOrganisation(o) {
    return [
        `Organisation: ${o.name ?? "(unnamed)"}`,
        `id: ${o.id ?? "?"}`,
        o.description ? `description: ${o.description}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatProviders(rows) {
    if (rows.length === 0)
        return "No add-on providers.";
    return rows
        .map((p, i) => `${i + 1}. ${p.name ?? p.providerId ?? "(unnamed)"} — id ${p.id ?? p.providerId ?? "?"}${p.shortDesc ? `\n   ${p.shortDesc}` : ""}`)
        .join("\n");
}
export function formatProvider(p) {
    return [
        `Add-on provider: ${p.name ?? "(unnamed)"}`,
        `id: ${p.id ?? p.providerId ?? "?"}`,
        p.shortDesc ? `description: ${p.shortDesc}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatPlans(rows) {
    if (rows.length === 0)
        return "No plans.";
    return rows
        .map((p, i) => `${i + 1}. ${p.name ?? p.slug ?? "(unnamed)"}${p.price !== undefined ? ` — ${p.price}` : ""}`)
        .join("\n");
}
export function formatEnv(rows) {
    if (rows.length === 0)
        return "No environment variables.";
    return `${rows.length} variable(s):\n` + rows.map((v) => `${v.name}=${v.value}`).join("\n");
}
export function formatDrains(rows) {
    if (rows.length === 0)
        return "No drains.";
    return rows.map((d, i) => `${i + 1}. ${d.url ?? "(no url)"}${d.type ? ` [${d.type}]` : ""}`).join("\n");
}
