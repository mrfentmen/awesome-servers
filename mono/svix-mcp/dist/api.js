const BASE = "https://api.svix.com";
export class SvixError extends Error {
    constructor(message) {
        super(message);
        this.name = "SvixError";
    }
}
function apiToken() {
    const token = process.env.SVIX_API_TOKEN;
    if (!token) {
        throw new SvixError("SVIX_API_TOKEN is not set. Create an API token at https://dashboard.svix.com/api-access and export it as SVIX_API_TOKEN.");
    }
    return token;
}
function asObj(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};
}
function asArr(value) {
    return Array.isArray(value) ? value : [];
}
function str(value, fallback = "") {
    if (typeof value === "string")
        return value;
    if (typeof value === "number" || typeof value === "boolean")
        return String(value);
    return fallback;
}
function optStr(value) {
    const s = str(value);
    return s === "" ? undefined : s;
}
function num(value) {
    if (typeof value === "number" && Number.isFinite(value))
        return value;
    if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)))
        return Number(value);
    return undefined;
}
function bool(value) {
    return typeof value === "boolean" ? value : undefined;
}
function strArr(value) {
    return asArr(value).filter((v) => typeof v === "string");
}
function safeJson(text) {
    try {
        return JSON.parse(text);
    }
    catch {
        return undefined;
    }
}
function encode(value) {
    return encodeURIComponent(value);
}
async function request(method, path, options = {}) {
    const url = new URL(BASE + path);
    for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value !== undefined && value !== "")
            url.searchParams.set(key, String(value));
    }
    const headers = {
        Authorization: `Bearer ${apiToken()}`,
        Accept: "application/json",
    };
    if (options.body !== undefined)
        headers["Content-Type"] = "application/json";
    const response = await fetch(url, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(25000),
    });
    const bodyText = await response.text();
    if (!response.ok) {
        const parsed = safeJson(bodyText);
        const errorBody = asObj(parsed);
        const detail = optStr(errorBody.detail) ?? optStr(errorBody.error) ?? optStr(errorBody.message) ?? bodyText;
        const code = optStr(errorBody.code);
        const suffix = code ? ` (${code})` : "";
        throw new SvixError(`Svix API ${response.status}${suffix}: ${detail.slice(0, 400)}`);
    }
    if (bodyText.trim() === "")
        return {};
    const parsed = safeJson(bodyText);
    if (parsed === undefined)
        throw new SvixError("Svix API returned a body that is not JSON");
    return parsed;
}
function parseApplication(value) {
    const o = asObj(value);
    return {
        id: str(o.id),
        name: str(o.name),
        uid: optStr(o.uid),
        rateLimit: num(o.rateLimit),
        createdAt: str(o.createdAt),
        updatedAt: str(o.updatedAt),
    };
}
function parseEndpoint(value) {
    const o = asObj(value);
    return {
        id: str(o.id),
        url: str(o.url),
        description: optStr(o.description),
        uid: optStr(o.uid),
        rateLimit: num(o.rateLimit),
        disabled: bool(o.disabled),
        filterTypes: strArr(o.filterTypes),
        channels: strArr(o.channels),
        createdAt: str(o.createdAt),
        updatedAt: str(o.updatedAt),
    };
}
function parseEndpointSecret(value) {
    const o = asObj(value);
    return { key: str(o.key), keyId: optStr(o.keyId) };
}
function parseMessage(value) {
    const o = asObj(value);
    return {
        id: str(o.id),
        eventType: str(o.eventType),
        eventId: optStr(o.eventId),
        channels: strArr(o.channels),
        payload: o.payload,
        timestamp: str(o.timestamp),
    };
}
function parseAttempt(value) {
    const o = asObj(value);
    return {
        id: str(o.id),
        msgId: str(o.msgId),
        endpointId: str(o.endpointId),
        url: optStr(o.url),
        responseStatusCode: num(o.responseStatusCode),
        response: str(o.response),
        responseDurationMs: num(o.responseDurationMs),
        status: str(o.status),
        timestamp: str(o.timestamp),
    };
}
function parseStats(value) {
    const o = asObj(value);
    return { success: num(o.success) ?? 0, pending: num(o.pending) ?? 0, fail: num(o.fail) ?? 0 };
}
function parseIntegration(value) {
    const o = asObj(value);
    return { id: str(o.id), name: str(o.name), createdAt: str(o.createdAt), updatedAt: str(o.updatedAt) };
}
function parsePaged(value, parse) {
    const o = asObj(value);
    const rows = Array.isArray(o.data) ? o.data : asArr(value);
    return {
        items: rows.map(parse),
        iterator: typeof o.iterator === "string" ? o.iterator : null,
        done: o.done === true,
    };
}
/* ---------- applications ---------- */
export async function listApplications(limit, iterator) {
    const raw = await request("GET", "/api/v1/app/", { query: { limit, iterator } });
    return parsePaged(raw, parseApplication);
}
export async function createApplication(body) {
    return parseApplication(await request("POST", "/api/v1/app/", { body }));
}
export async function getApplication(appId) {
    return parseApplication(await request("GET", `/api/v1/app/${encode(appId)}/`));
}
export async function updateApplication(appId, body) {
    return parseApplication(await request("PUT", `/api/v1/app/${encode(appId)}/`, { body }));
}
export async function deleteApplication(appId) {
    await request("DELETE", `/api/v1/app/${encode(appId)}/`);
}
/* ---------- endpoints ---------- */
export async function listEndpoints(appId, limit, iterator) {
    const raw = await request("GET", `/api/v1/app/${encode(appId)}/endpoint/`, { query: { limit, iterator } });
    return parsePaged(raw, parseEndpoint);
}
export async function createEndpoint(appId, body) {
    return parseEndpoint(await request("POST", `/api/v1/app/${encode(appId)}/endpoint/`, { body }));
}
export async function getEndpoint(appId, endpointId) {
    return parseEndpoint(await request("GET", `/api/v1/app/${encode(appId)}/endpoint/${encode(endpointId)}/`));
}
export async function updateEndpoint(appId, endpointId, body) {
    return parseEndpoint(await request("PUT", `/api/v1/app/${encode(appId)}/endpoint/${encode(endpointId)}/`, { body }));
}
export async function deleteEndpoint(appId, endpointId) {
    await request("DELETE", `/api/v1/app/${encode(appId)}/endpoint/${encode(endpointId)}/`);
}
export async function getEndpointSecret(appId, endpointId) {
    return parseEndpointSecret(await request("GET", `/api/v1/app/${encode(appId)}/endpoint/${encode(endpointId)}/secret/`));
}
export async function rotateEndpointSecret(appId, endpointId, body = {}) {
    return parseEndpointSecret(await request("POST", `/api/v1/app/${encode(appId)}/endpoint/${encode(endpointId)}/secret/rotate/`, {
        body,
    }));
}
export async function getEndpointStats(appId, endpointId, since, until) {
    return parseStats(await request("GET", `/api/v1/app/${encode(appId)}/endpoint/${encode(endpointId)}/stats/`, {
        query: { since, until },
    }));
}
/* ---------- messages ---------- */
export async function listMessages(appId, limit, iterator) {
    const raw = await request("GET", `/api/v1/app/${encode(appId)}/msg/`, { query: { limit, iterator } });
    return parsePaged(raw, parseMessage);
}
export async function createMessage(appId, body) {
    return parseMessage(await request("POST", `/api/v1/app/${encode(appId)}/msg/`, { body }));
}
export async function getMessage(appId, msgId) {
    return parseMessage(await request("GET", `/api/v1/app/${encode(appId)}/msg/${encode(msgId)}/`));
}
/* ---------- attempts ---------- */
export async function listMessageAttempts(appId, msgId, limit, iterator) {
    const raw = await request("GET", `/api/v1/app/${encode(appId)}/msg/${encode(msgId)}/attempt/`, {
        query: { limit, iterator },
    });
    return parsePaged(raw, parseAttempt);
}
export async function getAttempt(appId, msgId, attemptId) {
    return parseAttempt(await request("GET", `/api/v1/app/${encode(appId)}/msg/${encode(msgId)}/attempt/${encode(attemptId)}/`));
}
export async function listEndpointAttempts(appId, endpointId, limit, iterator) {
    const raw = await request("GET", `/api/v1/app/${encode(appId)}/attempt/endpoint/${encode(endpointId)}/`, {
        query: { limit, iterator },
    });
    return parsePaged(raw, parseAttempt);
}
/* ---------- integrations ---------- */
export async function listIntegrations(appId, limit, iterator) {
    const raw = await request("GET", `/api/v1/app/${encode(appId)}/integration/`, {
        query: { limit, iterator },
    });
    return parsePaged(raw, parseIntegration);
}
export async function createIntegration(appId, body) {
    return parseIntegration(await request("POST", `/api/v1/app/${encode(appId)}/integration/`, { body }));
}
export async function getIntegration(appId, integId) {
    return parseIntegration(await request("GET", `/api/v1/app/${encode(appId)}/integration/${encode(integId)}/`));
}
export async function updateIntegration(appId, integId, body) {
    return parseIntegration(await request("PUT", `/api/v1/app/${encode(appId)}/integration/${encode(integId)}/`, { body }));
}
export async function deleteIntegration(appId, integId) {
    await request("DELETE", `/api/v1/app/${encode(appId)}/integration/${encode(integId)}/`);
}
export async function getIntegrationKey(appId, integId) {
    return parseEndpointSecret(await request("GET", `/api/v1/app/${encode(appId)}/integration/${encode(integId)}/key/`));
}
export async function rotateIntegrationKey(appId, integId) {
    return parseEndpointSecret(await request("POST", `/api/v1/app/${encode(appId)}/integration/${encode(integId)}/key/rotate/`, {
        body: {},
    }));
}
/* ---------- formatters ---------- */
export function formatApplication(item, index) {
    const head = index === undefined ? item.name : `${index + 1}. ${item.name}`;
    const parts = [`id: ${item.id}`];
    if (item.uid)
        parts.push(`uid: ${item.uid}`);
    if (item.rateLimit !== undefined)
        parts.push(`rate limit: ${item.rateLimit}/s`);
    return `${head} — ${parts.join(" · ")}`;
}
export function formatEndpoint(item, index) {
    const head = index === undefined ? item.url : `${index + 1}. ${item.url}`;
    const parts = [`id: ${item.id}`];
    if (item.description)
        parts.push(item.description);
    if (item.disabled)
        parts.push("DISABLED");
    if (item.filterTypes.length > 0)
        parts.push(`events: ${item.filterTypes.join(", ")}`);
    if (item.channels.length > 0)
        parts.push(`channels: ${item.channels.join(", ")}`);
    if (item.rateLimit !== undefined)
        parts.push(`rate limit: ${item.rateLimit}/s`);
    return `${head} — ${parts.join(" · ")}`;
}
export function formatSecret(item) {
    const idPart = item.keyId ? ` (key id ${item.keyId})` : "";
    return `signing secret${idPart}: ${item.key}`;
}
export function formatMessage(item, index) {
    const head = index === undefined ? item.eventType : `${index + 1}. ${item.eventType}`;
    const parts = [`id: ${item.id}`];
    if (item.eventId)
        parts.push(`event id: ${item.eventId}`);
    if (item.channels.length > 0)
        parts.push(`channels: ${item.channels.join(", ")}`);
    parts.push(`sent: ${item.timestamp}`);
    return `${head} — ${parts.join(" · ")}`;
}
export function formatAttempt(item, index) {
    const head = index === undefined ? item.id : `${index + 1}. ${item.id}`;
    const parts = [`status: ${item.status}`];
    if (item.responseStatusCode !== undefined)
        parts.push(`HTTP ${item.responseStatusCode}`);
    if (item.url)
        parts.push(item.url);
    if (item.responseDurationMs !== undefined)
        parts.push(`${item.responseDurationMs} ms`);
    parts.push(`at ${item.timestamp}`);
    return `${head} — ${parts.join(" · ")}`;
}
export function formatStats(item) {
    const total = item.success + item.pending + item.fail;
    return `attempts: ${total} total · ${item.success} success · ${item.pending} pending · ${item.fail} fail`;
}
export function formatIntegration(item, index) {
    const head = index === undefined ? item.name : `${index + 1}. ${item.name}`;
    return `${head} — id: ${item.id} · created ${item.createdAt}`;
}
export function formatPage(page, format, what) {
    if (page.items.length === 0)
        return `No ${what} found.`;
    const lines = page.items.map((item, index) => format(item, index));
    const more = page.iterator
        ? `More available — pass iterator: ${page.iterator}`
        : page.done
            ? "End of list."
            : "No iterator returned.";
    return `${page.items.length} ${what}:\n${lines.join("\n")}\n${more}`;
}
