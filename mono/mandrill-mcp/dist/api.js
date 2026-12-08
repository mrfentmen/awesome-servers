/**
 * Mandrill client. Mandrill (Mailchimp Transactional) speaks a single
 * convention: every method is `POST https://mandrillapp.com/api/1.0/<name>.json`
 * with the API key inside the JSON body. There are no auth headers, and API
 * failures can come back as HTTP 500 (or HTTP 200) with
 * `{status: "error", name, message}` — so the body decides, not the status.
 */
const BASE = "https://mandrillapp.com/api/1.0";
export class MandrillError extends Error {
}
/** Read the API key, failing loudly with the env var name when it is absent. */
function apiKey() {
    const key = process.env.MANDRILL_API_KEY?.trim();
    if (!key) {
        throw new MandrillError("MANDRILL_API_KEY is not set. Create a transactional API key at " +
            "https://mandrillapp.com/settings/index and export it before starting the server.");
    }
    return key;
}
function asObj(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) ? v : {};
}
function asArr(v) {
    return Array.isArray(v) ? v : [];
}
function str(v) {
    return typeof v === "string" ? v : undefined;
}
function num(v) {
    return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}
function bool(v) {
    return typeof v === "boolean" ? v : undefined;
}
function field(obj, key) {
    return asObj(obj)[key];
}
/** POST one Mandrill method with the key merged into the body. Returns the raw payload. */
async function post(method, body = {}) {
    const payload = { key: apiKey(), ...body };
    let res;
    try {
        res = await fetch(`${BASE}${method}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(30000),
        });
    }
    catch (e) {
        const detail = e instanceof Error ? e.message : String(e);
        throw new MandrillError(`Cannot reach Mandrill at ${BASE}: ${detail}`);
    }
    const raw = await res.text();
    if (raw.trim() === "") {
        if (!res.ok)
            throw new MandrillError(`Mandrill ${res.status} on ${method} with an empty body`);
        return null;
    }
    let parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch {
        throw new MandrillError(`Mandrill returned non-JSON (${res.status}) on ${method}: ${raw.slice(0, 200)}`);
    }
    const obj = asObj(parsed);
    const status = str(obj.status);
    if (status === "error" || status === "invalid-key" || status === "payment-required") {
        const message = str(obj.message) ?? str(obj.name) ?? "unknown Mandrill error";
        throw new MandrillError(`Mandrill ${status}: ${message}`);
    }
    if (!res.ok) {
        throw new MandrillError(`Mandrill ${res.status} on ${method}: ${str(obj.message) ?? raw.slice(0, 200)}`);
    }
    return parsed;
}
/** Pull a list out of the payload whether it is a bare array or wrapped. */
function payloadList(payload, keys) {
    if (Array.isArray(payload))
        return payload;
    const obj = asObj(payload);
    for (const key of keys) {
        const candidate = obj[key];
        if (Array.isArray(candidate))
            return candidate;
    }
    return [];
}
function parseSendResult(v) {
    return {
        email: str(field(v, "email")) ?? "(unknown)",
        status: str(field(v, "status")) ?? "unknown",
        rejectReason: str(field(v, "reject_reason")),
        id: str(field(v, "_id")),
    };
}
function parseMessageInfo(v) {
    return {
        id: str(field(v, "_id")) ?? str(field(v, "id")) ?? "(unknown)",
        email: str(field(v, "email")),
        subject: str(field(v, "subject")),
        sender: str(field(v, "sender")),
        template: str(field(v, "template")),
        state: str(field(v, "state")),
        ts: num(field(v, "ts")),
        opens: num(field(v, "opens")) ?? asArr(field(v, "opens_detail")).length,
        clicks: num(field(v, "clicks")) ?? asArr(field(v, "clicks_detail")).length,
    };
}
export async function sendEmail(message) {
    return payloadList(await post("/messages/send.json", { message }), ["messages"]).map(parseSendResult);
}
export async function sendTemplateEmail(templateName, templateContent, message) {
    return payloadList(await post("/messages/send-template.json", {
        template_name: templateName,
        template_content: templateContent,
        message,
    }), ["messages"]).map(parseSendResult);
}
export async function sendRawEmail(args) {
    return payloadList(await post("/messages/send-raw.json", {
        raw_message: args.rawMessage,
        to: args.to,
        from_email: args.fromEmail,
        from_name: args.fromName,
        subject: args.subject,
    }), ["messages"]).map(parseSendResult);
}
export async function searchMessages(query, options = {}) {
    return payloadList(await post("/messages/search.json", {
        query,
        limit: options.limit,
        date_from: options.dateFrom,
        date_to: options.dateTo,
        senders: options.senders,
    }), ["messages"]).map(parseMessageInfo);
}
export async function getMessageInfo(id) {
    const payload = await post("/messages/info.json", { id });
    const obj = asObj(payload);
    return Object.keys(obj).length === 0 ? null : parseMessageInfo(payload);
}
/** Mandrill returns the stored HTML as a bare JSON string. */
export async function getMessageContent(id) {
    const payload = await post("/messages/content.json", { id });
    if (typeof payload === "string")
        return payload;
    throw new MandrillError("Mandrill returned no message content for that id");
}
export async function listScheduledMessages(to) {
    return payloadList(await post("/messages/list-scheduled.json", { to }), ["messages"]).map(parseMessageInfo);
}
export async function cancelScheduledMessage(id) {
    const payload = await post("/messages/cancel-scheduled.json", { id });
    return str(payload) ?? `Cancelled ${id}.`;
}
export async function rescheduleMessage(id, sendAt) {
    const payload = await post("/messages/reschedule.json", { id, send_at: sendAt });
    return str(payload) ?? `Rescheduled ${id} for ${sendAt}.`;
}
export async function parseEmail(rawMessage) {
    return asObj(await post("/messages/parse.json", { raw_message: rawMessage }));
}
function parseTemplate(v) {
    return {
        slug: str(field(v, "slug")) ?? str(field(v, "name")) ?? "(unknown)",
        name: str(field(v, "name")),
        subject: str(field(v, "subject")),
        publishName: str(field(v, "publish_name")),
        publishedAt: str(field(v, "published_at")),
        createdAt: str(field(v, "created_at")),
        updatedAt: str(field(v, "updated_at")),
    };
}
export async function addTemplate(args) {
    return parseTemplate(await post("/templates/add.json", {
        name: args.name,
        code: args.code,
        from_email: args.fromEmail,
        from_name: args.fromName,
        subject: args.subject,
        text: args.text,
    }));
}
export async function listTemplates() {
    return payloadList(await post("/templates/list.json", {}), ["templates"]).map(parseTemplate);
}
export async function getTemplate(name) {
    const payload = await post("/templates/info.json", { name });
    return Object.keys(asObj(payload)).length === 0 ? null : parseTemplate(payload);
}
export async function updateTemplate(name, fields) {
    return parseTemplate(await post("/templates/update.json", {
        name,
        code: fields.code,
        from_email: fields.fromEmail,
        from_name: fields.fromName,
        subject: fields.subject,
        text: fields.text,
    }));
}
export async function deleteTemplate(name) {
    await post("/templates/delete.json", { name });
    return `Deleted template ${name}.`;
}
export async function renderTemplate(templateName, templateContent, mergeVars = []) {
    const payload = await post("/templates/render.json", {
        template_name: templateName,
        template_content: templateContent,
        merge_vars: mergeVars,
    });
    return str(field(payload, "html")) ?? JSON.stringify(payload).slice(0, 2000);
}
export async function publishTemplate(name, code) {
    return parseTemplate(await post("/templates/publish.json", { name, code }));
}
// ------------------------------------------------------------------- users
export async function ping() {
    const payload = await post("/users/ping.json", {});
    const pong = str(field(payload, "PING")) ?? str(field(payload, "ping"));
    return pong === "PONG!" ? "PONG!" : JSON.stringify(payload).slice(0, 200);
}
export async function getUserInfo() {
    const payload = await post("/users/info.json", {});
    return {
        username: str(field(payload, "username")),
        email: str(field(payload, "email")),
        reputation: num(field(payload, "reputation")),
        hourlyQuota: num(field(payload, "hourly_quota")),
        backlog: num(field(payload, "backlog")),
    };
}
export async function listSenders() {
    return payloadList(await post("/users/senders.json", {}), ["senders"]).map(asObj);
}
function parseTag(v) {
    return {
        tag: str(field(v, "tag")) ?? "(unknown)",
        sent: num(field(v, "sent")),
        hardBounces: num(field(v, "hard_bounces")),
        softBounces: num(field(v, "soft_bounces")),
        rejects: num(field(v, "rejects")),
        opens: num(field(v, "opens")),
        clicks: num(field(v, "clicks")),
        uniqueOpens: num(field(v, "unique_opens")),
        uniqueClicks: num(field(v, "unique_clicks")),
    };
}
export async function listTags() {
    return payloadList(await post("/tags/list.json", {}), ["tags"]).map(parseTag);
}
export async function deleteTag(tag) {
    await post("/tags/delete.json", { tag });
    return `Deleted tag ${tag}.`;
}
function parseReject(v) {
    return {
        email: str(field(v, "email")) ?? "(unknown)",
        reason: str(field(v, "reason")),
        detail: str(field(v, "detail")),
        createdAt: str(field(v, "created_at")),
        expired: bool(field(v, "expired")),
    };
}
export async function listRejects(includeExpired = false) {
    return payloadList(await post("/rejects/list.json", { include_expired: includeExpired }), ["rejects"]).map(parseReject);
}
export async function deleteReject(email) {
    await post("/rejects/delete.json", { email });
    return `Removed ${email} from the rejection list.`;
}
function parseWebhook(v) {
    return {
        id: num(field(v, "id")) ?? 0,
        url: str(field(v, "url")) ?? "(unknown)",
        description: str(field(v, "description")),
        createdAt: str(field(v, "created_at")),
        lastSentAt: str(field(v, "last_sent_at")),
        batchesSent: num(field(v, "batches_sent")),
        batchesFailed: num(field(v, "batches_failed")),
    };
}
export async function listWebhooks() {
    return payloadList(await post("/webhooks/list.json", {}), ["webhooks"]).map(parseWebhook);
}
export async function addWebhook(url, description, events = []) {
    return parseWebhook(await post("/webhooks/add.json", { url, description, events }));
}
export async function deleteWebhook(id) {
    await post("/webhooks/delete.json", { id });
    return `Deleted webhook ${id}.`;
}
export async function listInboundDomains() {
    return payloadList(await post("/inbound/domains.json", {}), ["domains"]).map((v) => ({
        domain: str(field(v, "domain")) ?? "(unknown)",
        created_at: str(field(v, "created_at")),
        valid_mx: bool(field(v, "valid_mx")),
    }));
}
export async function listInboundRoutes(domain) {
    return payloadList(await post("/inbound/routes.json", { domain }), ["routes"]).map(asObj);
}
export async function addInboundDomain(domain) {
    const payload = await post("/inbound/add-domain.json", { domain });
    return {
        domain: str(field(payload, "domain")) ?? domain,
        created_at: str(field(payload, "created_at")),
        valid_mx: bool(field(payload, "valid_mx")),
    };
}
function parseSubaccount(v) {
    return {
        id: str(field(v, "id")) ?? "(unknown)",
        name: str(field(v, "name")),
        reputation: num(field(v, "reputation")),
        status: str(field(v, "status")),
        createdAt: str(field(v, "created_at")),
    };
}
export async function listSubaccounts() {
    return payloadList(await post("/subaccounts/list.json", {}), ["subaccounts"]).map(parseSubaccount);
}
export async function addSubaccount(id, name, notes) {
    return parseSubaccount(await post("/subaccounts/add.json", { id, name, notes }));
}
// -------------------------------------------------------------- reporting
export async function listUrls() {
    return payloadList(await post("/urls/list.json", {}), ["urls"]).map(asObj);
}
export async function listExports() {
    return payloadList(await post("/exports/list.json", {}), ["exports"]).map(asObj);
}
export async function listMetadata() {
    return payloadList(await post("/metadata/list.json", {}), ["metadata"]).map(asObj);
}
export async function listAllowlist() {
    return payloadList(await post("/allowlists/list.json", {}), ["allowlists"]).map(asObj);
}
// ------------------------------------------------------------- formatters
export function formatSendResults(results) {
    if (results.length === 0)
        return "Mandrill accepted the request but returned no per-recipient results.";
    return results
        .map((r, i) => {
        const lines = [`${i + 1}. ${r.email} — ${r.status}`];
        if (r.rejectReason)
            lines.push(`   reason: ${r.rejectReason}`);
        if (r.id)
            lines.push(`   id: ${r.id}`);
        return lines.join("\n");
    })
        .join("\n");
}
export function formatMessage(m, index) {
    const parts = [`${index !== undefined ? `${index + 1}. ` : ""}${m.subject ?? "(no subject)"} → ${m.email ?? "?"}`];
    parts.push(`id: ${m.id} | state: ${m.state ?? "?"} | template: ${m.template ?? "none"}`);
    parts.push(`opens: ${m.opens} | clicks: ${m.clicks}`);
    if (m.ts)
        parts.push(`sent: ${new Date(m.ts * 1000).toISOString()}`);
    return parts.join("\n");
}
export function formatTemplate(t, index) {
    const parts = [`${index !== undefined ? `${index + 1}. ` : ""}${t.slug}`];
    const meta = [t.subject ? `subject: ${t.subject}` : null, t.publishedAt ? `published: ${t.publishedAt}` : null]
        .filter(Boolean)
        .join(" | ");
    if (meta)
        parts.push(meta);
    return parts.join("\n");
}
export function formatTag(t, index) {
    return (`${index !== undefined ? `${index + 1}. ` : ""}${t.tag} — sent ${t.sent ?? 0}, ` +
        `opens ${t.opens ?? 0}, clicks ${t.clicks ?? 0}, bounces ${(t.hardBounces ?? 0) + (t.softBounces ?? 0)}`);
}
export function formatReject(r, index) {
    const parts = [`${index !== undefined ? `${index + 1}. ` : ""}${r.email} — ${r.reason ?? "unknown reason"}`];
    if (r.detail)
        parts.push(`   ${r.detail}`);
    if (r.createdAt)
        parts.push(`   since ${r.createdAt}`);
    return parts.join("\n");
}
export function formatWebhook(w, index) {
    const parts = [`${index !== undefined ? `${index + 1}. ` : ""}#${w.id} ${w.url}`];
    if (w.description)
        parts.push(`   ${w.description}`);
    parts.push(`   sent ${w.batchesSent ?? 0} | failed ${w.batchesFailed ?? 0}`);
    return parts.join("\n");
}
export function formatSubaccount(s, index) {
    return (`${index !== undefined ? `${index + 1}. ` : ""}${s.id}` +
        `${s.name ? ` (${s.name})` : ""} — reputation ${s.reputation ?? 0}, status ${s.status ?? "?"}`);
}
/** Compact rendering for endpoints whose payload shape Mandrill does not pin down. */
export function formatRows(rows, emptyMessage) {
    if (rows.length === 0)
        return emptyMessage;
    return rows
        .map((row, i) => {
        const entries = Object.entries(row)
            .filter(([, v]) => v !== null && v !== undefined && typeof v !== "object")
            .slice(0, 8)
            .map(([k, v]) => `${k}: ${String(v)}`);
        return `${i + 1}. ${entries.length > 0 ? entries.join(" | ") : JSON.stringify(row).slice(0, 160)}`;
    })
        .join("\n");
}
