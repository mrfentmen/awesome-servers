/**
 * GoCardless client. REST API v2, documented at https://docs.gocardless.com.
 * Live and sandbox hosts are identical apart from the base URL. Every request
 * needs a Bearer access token and a pinned `GoCardless-Version` header.
 *
 * Amounts are always integers in the minor unit (pence, cents), never floats.
 */
const SANDBOX = "https://api-sandbox.gocardless.com";
const LIVE = "https://api.gocardless.com";
const API_VERSION = "2015-07-06";
export class GcError extends Error {
}
export function baseUrl() {
    return process.env.GOCARDLESS_ENVIRONMENT === "sandbox" ? SANDBOX : LIVE;
}
function accessToken() {
    const token = process.env.GOCARDLESS_ACCESS_TOKEN;
    if (!token) {
        throw new GcError("GOCARDLESS_ACCESS_TOKEN is not set. Create an access token in the GoCardless dashboard " +
            "(Developers -> API tokens) and export it before starting the server.");
    }
    return token;
}
async function request(method, path, body) {
    const res = await fetch(`${baseUrl()}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${accessToken()}`,
            "GoCardless-Version": API_VERSION,
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
    });
    const raw = await res.text();
    let parsed = null;
    if (raw) {
        try {
            parsed = JSON.parse(raw);
        }
        catch {
            parsed = null;
        }
    }
    if (!res.ok) {
        const err = parsed;
        const reason = err?.error?.message ?? res.statusText;
        const details = (err?.error?.errors ?? [])
            .map((e) => `${e.field ?? "field"}: ${e.message ?? "invalid"}`)
            .join("; ");
        throw new GcError(`GoCardless ${method} ${path} failed (${res.status}): ${reason}${details ? ` - ${details}` : ""}`);
    }
    return parsed;
}
function items(payload, collection) {
    return payload[collection] ?? [];
}
export function money(amount, currency) {
    return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
}
function when(value) {
    return value ? value.replace("T", " ").replace(/\..*$/, " UTC") : "unknown";
}
export async function listCustomers(limit) {
    const data = await request("GET", `/customers?limit=${limit}`);
    return items(data, "customers");
}
export async function getCustomer(id) {
    return request("GET", `/customers/${encodeURIComponent(id)}`);
}
export async function createCustomer(input) {
    const data = await request("POST", "/customers", {
        customers: input,
    });
    return data.customers;
}
export async function listPayments(limit, status) {
    const query = status
        ? `/payments?limit=${limit}&status=${encodeURIComponent(status)}`
        : `/payments?limit=${limit}`;
    const data = await request("GET", query);
    return items(data, "payments");
}
export async function getPayment(id) {
    return request("GET", `/payments/${encodeURIComponent(id)}`);
}
export async function createPayment(input) {
    const data = await request("POST", "/payments", {
        payments: {
            amount: input.amount,
            currency: input.currency,
            description: input.description,
            charge_date: input.charge_date,
            reference: input.reference,
            links: { mandate: input.mandate_id },
        },
    });
    return data.payments;
}
export async function paymentAction(id, action) {
    const data = await request("POST", `/payments/${encodeURIComponent(id)}/actions/${action}`);
    return data.payments;
}
export async function listRefunds(limit) {
    const data = await request("GET", `/refunds?limit=${limit}`);
    return items(data, "refunds");
}
export async function createRefund(paymentId, amount, currency) {
    const refund = { links: { payment: paymentId } };
    if (amount !== undefined)
        refund.amount = amount;
    if (currency !== undefined)
        refund.currency = currency;
    const data = await request("POST", "/refunds", { refunds: refund });
    return data.refunds;
}
export async function listMandates(limit) {
    const data = await request("GET", `/mandates?limit=${limit}`);
    return items(data, "mandates");
}
export async function getMandate(id) {
    return request("GET", `/mandates/${encodeURIComponent(id)}`);
}
export async function mandateAction(id, action) {
    const data = await request("POST", `/mandates/${encodeURIComponent(id)}/actions/${action}`);
    return data.mandates;
}
export async function listSubscriptions(limit) {
    const data = await request("GET", `/subscriptions?limit=${limit}`);
    return items(data, "subscriptions");
}
export async function createSubscription(input) {
    const data = await request("POST", "/subscriptions", {
        subscriptions: {
            amount: input.amount,
            currency: input.currency,
            interval_unit: input.interval_unit,
            name: input.name,
            count: input.count,
            links: { mandate: input.mandate_id },
        },
    });
    return data.subscriptions;
}
export async function cancelSubscription(id) {
    const data = await request("POST", `/subscriptions/${encodeURIComponent(id)}/actions/cancel`);
    return data.subscriptions;
}
export async function listPayouts(limit) {
    const data = await request("GET", `/payouts?limit=${limit}`);
    return items(data, "payouts");
}
export async function getBalance(id) {
    return request("GET", `/balances/${encodeURIComponent(id)}`);
}
export async function listEvents(limit) {
    const data = await request("GET", `/events?limit=${limit}`);
    return items(data, "events");
}
export function formatCustomer(c, index) {
    const name = [c.given_name, c.family_name].filter(Boolean).join(" ") || c.company_name || "unnamed";
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${name} - ${c.email ?? "no email"}`,
        `id: ${c.id}${c.country_code ? ` | country: ${c.country_code}` : ""}`,
        `created: ${when(c.created_at)}`,
    ].join("\n");
}
export function formatPayment(p, index) {
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${money(p.amount, p.currency)} - ${p.status}`,
        `id: ${p.id}${p.description ? ` | ${p.description}` : ""}`,
        `charge date: ${p.charge_date ?? "not set"} | created: ${when(p.created_at)}`,
    ].join("\n");
}
export function formatRefund(r, index) {
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${money(r.amount, r.currency)} - ${r.status ?? "pending"}`,
        `id: ${r.id}${r.links?.payment ? ` | payment: ${r.links.payment}` : ""}`,
        `created: ${when(r.created_at)}`,
    ].join("\n");
}
export function formatMandate(m, index) {
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${m.status}${m.scheme ? ` - ${m.scheme}` : ""}`,
        `id: ${m.id}`,
        `created: ${when(m.created_at)}`,
    ].join("\n");
}
export function formatSubscription(s, index) {
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${s.name ?? "Subscription"} - ${money(s.amount, s.currency)}`,
        `status: ${s.status} | every ${s.interval ?? 1} ${s.interval_unit ?? "month"}(s)`,
        `id: ${s.id} | created: ${when(s.created_at)}`,
    ].join("\n");
}
export function formatPayout(p, index) {
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${money(p.amount, p.currency)} - ${p.status}`,
        `id: ${p.id} | arrives: ${p.arrival_date ?? "unknown"}`,
    ].join("\n");
}
export function formatBalance(b) {
    return [
        `${b.name ?? "Balance"}: ${money(b.amount, b.currency)}`,
        `id: ${b.id}${b.balance_type ? ` | type: ${b.balance_type}` : ""}`,
    ].join("\n");
}
export function formatEvent(e, index) {
    return [
        `${index !== undefined ? `${index + 1}. ` : ""}${e.action} (${e.resource_type})`,
        `id: ${e.id} | at: ${when(e.created_at)}`,
    ].join("\n");
}
