/**
 * Sinao client. Every path below comes from the published OpenAPI spec
 * (sinao.app 1.1.0) — no guessed routes.
 *
 * Auth: bearer API key. Base is overridable so self-hosted / sandbox
 * installations (api.sinao.dev, api.sinao.test) work.
 */
const DEFAULT_BASE = "https://api.sinao.app/v1";
export class SinaoError extends Error {
}
function baseUrl() {
    return (process.env.SINAO_BASE_URL || DEFAULT_BASE).replace(/\/+$/, "");
}
function apiKey() {
    const key = process.env.SINAO_API_KEY;
    if (!key)
        throw new SinaoError("Missing SINAO_API_KEY environment variable");
    return key;
}
function asObj(v) {
    return typeof v === "object" && v !== null ? v : {};
}
const LIST_KEYS = ["data", "results", "items", "apps", "categories", "invitations", "profiles", "rows"];
function asArr(v) {
    if (Array.isArray(v))
        return v;
    const o = asObj(v);
    for (const k of LIST_KEYS) {
        const candidate = o[k];
        if (Array.isArray(candidate))
            return candidate;
    }
    return [];
}
function str(v) {
    return typeof v === "string" && v.length > 0 ? v : undefined;
}
async function request(path, init) {
    const headers = {
        authorization: `Bearer ${apiKey()}`,
        accept: "application/json",
        ...(init?.headers ?? {}),
    };
    if (init?.body)
        headers["content-type"] = "application/json";
    const res = await fetch(`${baseUrl()}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(25000),
    });
    const text = await res.text();
    if (!res.ok) {
        let detail = "";
        try {
            const body = asObj(JSON.parse(text));
            detail = str(body.message) ?? str(body.error) ?? str(body.detail) ?? "";
        }
        catch {
            /* error body was not JSON — status alone is enough */
        }
        throw new SinaoError(`Sinao error ${res.status} for ${path}${detail ? `: ${detail}` : ""}`);
    }
    if (!text)
        return {};
    try {
        return JSON.parse(text);
    }
    catch {
        throw new SinaoError(`Sinao returned non-JSON for ${path}`);
    }
}
// ---------------------------------------------------------------- parsers
function parseApp(v) {
    const o = asObj(v);
    return {
        id: str(o.id) ?? str(o._id) ?? str(o.appId),
        name: str(o.name),
        description: str(o.description),
        createdAt: str(o.createdAt) ?? str(o.created_at),
    };
}
function parseProfile(v) {
    const o = asObj(v);
    return {
        id: str(o.id) ?? str(o._id),
        name: str(o.name),
        label: str(o.label) ?? str(o.description),
    };
}
function parseInvitation(v) {
    const o = asObj(v);
    return {
        id: str(o.id) ?? str(o._id),
        email: str(o.email) ?? str(o.mail),
        status: str(o.status) ?? str(o.state),
        createdAt: str(o.createdAt) ?? str(o.created_at),
    };
}
function parseUserAccess(v) {
    const o = asObj(v);
    const profile = asObj(o.profile);
    return {
        userId: str(o.userId) ?? str(o.user_id) ?? str(o.id),
        role: str(o.role) ?? str(o.policy) ?? str(o.access),
        profileId: str(o.profileId) ?? str(profile.id),
        profileName: str(o.profileName) ?? str(profile.name),
    };
}
function parseCategory(v) {
    const o = asObj(v);
    return {
        id: str(o.id) ?? str(o._id),
        name: str(o.name) ?? str(o.label),
        code: str(o.code) ?? str(o.number),
        type: str(o.type) ?? str(o.categoryType),
    };
}
// ------------------------------------------------------------- operations
export async function listApps() {
    return asArr(await request("/apps")).map(parseApp);
}
export async function getApp(appId) {
    return parseApp(await request(`/apps/${encodeURIComponent(appId)}`));
}
export async function createApp(name, description) {
    return parseApp(await request("/apps", {
        method: "POST",
        body: JSON.stringify(description ? { name, description } : { name }),
    }));
}
export async function getAppAccess(appId) {
    return asArr(await request(`/apps/${encodeURIComponent(appId)}/access`)).map(parseUserAccess);
}
export async function listAccessProfiles(appId) {
    return asArr(await request(`/apps/${encodeURIComponent(appId)}/access/profiles`)).map(parseProfile);
}
export async function listInvitations(appId) {
    return asArr(await request(`/apps/${encodeURIComponent(appId)}/access/invite`)).map(parseInvitation);
}
export async function inviteUser(appId, email, profileId) {
    return parseInvitation(await request(`/apps/${encodeURIComponent(appId)}/access/invite`, {
        method: "POST",
        body: JSON.stringify(profileId ? { email, profileId } : { email }),
    }));
}
export async function deleteInvitation(appId, invitationId) {
    await request(`/apps/${encodeURIComponent(appId)}/access/invite/${encodeURIComponent(invitationId)}`, { method: "DELETE" });
}
export async function getUserAccess(appId, userId) {
    return parseUserAccess(await request(`/apps/${encodeURIComponent(appId)}/access/${encodeURIComponent(userId)}`));
}
export async function setUserAccess(appId, userId, profileId, role) {
    return parseUserAccess(await request(`/apps/${encodeURIComponent(appId)}/access/${encodeURIComponent(userId)}`, { method: "POST", body: JSON.stringify(role ? { profileId, role } : { profileId }) }));
}
export async function deleteUserAccess(appId, userId) {
    await request(`/apps/${encodeURIComponent(appId)}/access/${encodeURIComponent(userId)}`, { method: "DELETE" });
}
export async function listAccountCategories(appId) {
    return asArr(await request(`/apps/${encodeURIComponent(appId)}/accountcategories/`)).map(parseCategory);
}
export async function getAccountCategory(appId, categoryId) {
    return parseCategory(await request(`/apps/${encodeURIComponent(appId)}/accountcategories/${encodeURIComponent(categoryId)}`));
}
export async function createAccountCategory(appId, name, code, type) {
    const body = { name };
    if (code)
        body.code = code;
    if (type)
        body.type = type;
    return parseCategory(await request(`/apps/${encodeURIComponent(appId)}/accountcategories/`, {
        method: "POST",
        body: JSON.stringify(body),
    }));
}
export async function updateAccountCategory(appId, categoryId, patch) {
    const body = {};
    if (patch.name)
        body.name = patch.name;
    if (patch.code)
        body.code = patch.code;
    if (patch.type)
        body.type = patch.type;
    if (Object.keys(body).length === 0)
        throw new SinaoError("Nothing to update");
    return parseCategory(await request(`/apps/${encodeURIComponent(appId)}/accountcategories/${encodeURIComponent(categoryId)}`, { method: "POST", body: JSON.stringify(body) }));
}
// ------------------------------------------------------------- formatters
export function formatApp(a, index) {
    const lines = [`${index !== undefined ? `${index + 1}. ` : ""}${a.name ?? "(unnamed app)"}`];
    if (a.id)
        lines.push(`id: ${a.id}`);
    if (a.description)
        lines.push(a.description);
    if (a.createdAt)
        lines.push(`created: ${a.createdAt}`);
    return lines.join("\n");
}
export function formatApps(rows) {
    if (rows.length === 0)
        return "No apps.";
    return `${rows.length} app(s):\n\n${rows.map((r, i) => formatApp(r, i)).join("\n\n")}`;
}
export function formatProfile(p, index) {
    return `${index !== undefined ? `${index + 1}. ` : ""}${p.name ?? p.label ?? "(profile)"}${p.id ? ` (${p.id})` : ""}`;
}
export function formatProfiles(rows) {
    if (rows.length === 0)
        return "No access profiles.";
    return `${rows.length} profile(s):\n\n${rows.map((r, i) => formatProfile(r, i)).join("\n")}`;
}
export function formatInvitation(inv, index) {
    const bits = [inv.email ?? "(no email)"];
    if (inv.status)
        bits.push(inv.status);
    if (inv.id)
        bits.push(`id: ${inv.id}`);
    return `${index !== undefined ? `${index + 1}. ` : ""}${bits.join(" — ")}`;
}
export function formatInvitations(rows) {
    if (rows.length === 0)
        return "No pending invitations.";
    return `${rows.length} invitation(s):\n\n${rows.map((r, i) => formatInvitation(r, i)).join("\n")}`;
}
export function formatUserAccess(a, index) {
    const bits = [a.userId ?? "(user)"];
    if (a.role)
        bits.push(`role: ${a.role}`);
    if (a.profileName ?? a.profileId)
        bits.push(`profile: ${a.profileName ?? a.profileId}`);
    return `${index !== undefined ? `${index + 1}. ` : ""}${bits.join(" · ")}`;
}
export function formatAccessList(rows) {
    if (rows.length === 0)
        return "No users with access.";
    return `${rows.length} user(s) with access:\n\n${rows.map((r, i) => formatUserAccess(r, i)).join("\n")}`;
}
export function formatCategory(c, index) {
    const bits = [c.name ?? "(category)"];
    if (c.code)
        bits.push(c.code);
    if (c.type)
        bits.push(c.type);
    if (c.id)
        bits.push(`id: ${c.id}`);
    return `${index !== undefined ? `${index + 1}. ` : ""}${bits.join(" · ")}`;
}
export function formatCategories(rows) {
    if (rows.length === 0)
        return "No account categories.";
    return `${rows.length} category(ies):\n\n${rows.map((r, i) => formatCategory(r, i)).join("\n")}`;
}
export function errorMessage(e) {
    if (e instanceof SinaoError)
        return `Error: ${e.message}`;
    if (e instanceof Error)
        return `Error: ${e.message}`;
    return `Error: ${String(e)}`;
}
