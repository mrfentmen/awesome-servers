/**
 * Checkout.com client. Payments, refunds, customers, card tokens,
 * instruments and disputes against the documented REST API.
 *
 * Amounts are always integers in the currency's minor unit
 * (e.g. 1050 = 10.50 USD).
 */
const SANDBOX = "https://api.sandbox.checkout.com";
const LIVE = "https://api.checkout.com";
export function baseUrl() {
    return process.env.CHECKOUT_ENVIRONMENT?.toLowerCase() === "sandbox" ? SANDBOX : LIVE;
}
export class CheckoutError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
        this.name = "CheckoutError";
    }
}
function secretKey() {
    const key = process.env.CHECKOUT_SECRET_KEY;
    if (!key) {
        throw new CheckoutError("CHECKOUT_SECRET_KEY is not set. Export your Checkout.com secret key (sk_sbox_... or sk_...).");
    }
    return key;
}
function summarise(body) {
    if (typeof body === "string")
        return body.slice(0, 300);
    if (body && typeof body === "object") {
        const b = body;
        const parts = [b.message, b.error_type, ...(b.error_codes ?? [])].filter(Boolean);
        if (parts.length)
            return parts.join(" | ");
    }
    return "unknown error";
}
async function request(path, method = "GET", body) {
    const res = await fetch(`${baseUrl()}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${secretKey()}`,
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
    });
    const raw = await res.text();
    let parsed;
    if (raw) {
        try {
            parsed = JSON.parse(raw);
        }
        catch {
            parsed = raw;
        }
    }
    if (!res.ok) {
        throw new CheckoutError(`Checkout.com error ${res.status}: ${summarise(parsed)}`, res.status);
    }
    return parsed;
}
function money(amount, currency) {
    if (amount === undefined)
        return "amount unknown";
    return `${(amount / 100).toFixed(2)} ${currency ?? ""}`.trim();
}
export function createPayment(input) {
    const body = {
        source: { type: "token", token: input.token },
        amount: input.amount,
        currency: input.currency,
        reference: input.reference,
        capture: input.capture ?? true,
    };
    if (input.customerEmail || input.customerName) {
        body.customer = { email: input.customerEmail, name: input.customerName };
    }
    return request("/payments", "POST", body);
}
export function getPayment(paymentId) {
    return request(`/payments/${encodeURIComponent(paymentId)}`);
}
export function getPaymentActions(paymentId) {
    return request(`/payments/${encodeURIComponent(paymentId)}/actions`);
}
export function capturePayment(paymentId, amount, reference) {
    return request(`/payments/${encodeURIComponent(paymentId)}/captures`, "POST", {
        amount,
        reference,
    });
}
export function voidPayment(paymentId, reference) {
    return request(`/payments/${encodeURIComponent(paymentId)}/voids`, "POST", { reference });
}
export function refundPayment(paymentId, amount, reference) {
    return request(`/payments/${encodeURIComponent(paymentId)}/refunds`, "POST", { amount, reference });
}
export function getRefund(refundId) {
    return request(`/refunds/${encodeURIComponent(refundId)}`);
}
export function createCustomer(email, name) {
    return request("/customers", "POST", { email, name });
}
export function getCustomer(customerId) {
    return request(`/customers/${encodeURIComponent(customerId)}`);
}
export function createCardToken(input) {
    return request("/tokens", "POST", {
        type: "card",
        number: input.number,
        expiry_month: input.expiryMonth,
        expiry_year: input.expiryYear,
        cvv: input.cvv,
        name: input.name,
    });
}
export function createInstrument(token) {
    return request("/instruments", "POST", { token });
}
export function getInstrument(instrumentId) {
    return request(`/instruments/${encodeURIComponent(instrumentId)}`);
}
export function listDisputes(limit = 10) {
    return request(`/disputes?limit=${limit}`);
}
export function getDispute(disputeId) {
    return request(`/disputes/${encodeURIComponent(disputeId)}`);
}
export function formatPayment(p) {
    return [
        `Payment ${p.id}`,
        `Status: ${p.status}${p.approved === false ? " (declined)" : ""}`,
        `Amount: ${money(p.amount, p.currency)}`,
        p.reference ? `Reference: ${p.reference}` : "",
        p.customer?.email ? `Customer: ${p.customer.email}` : "",
        p.source?.last4 ? `Card: ${p.source.scheme ?? "card"} ****${p.source.last4}` : "",
        p.response_summary ? `Response: ${p.response_summary} (${p.response_code ?? "-"})` : "",
        p.created_at ? `Created: ${p.created_at}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatAction(a) {
    return [
        `${a.type} ${a.id}`,
        a.amount !== undefined ? `Amount: ${money(a.amount, undefined)}` : "",
        a.response_summary ? `Response: ${a.response_summary} (${a.response_code ?? "-"})` : "",
        a.processed_on ? `Processed: ${a.processed_on}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatRefund(r) {
    return [
        `Refund ${r.id}`,
        r.status ? `Status: ${r.status}` : "",
        r.amount !== undefined ? `Amount: ${money(r.amount, r.currency)}` : "",
        r.payment_id ? `Payment: ${r.payment_id}` : "",
        r.reference ? `Reference: ${r.reference}` : "",
        r.created_on ? `Created: ${r.created_on}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatCustomer(c) {
    return [`Customer ${c.id}`, c.email ? `Email: ${c.email}` : "", c.name ? `Name: ${c.name}` : ""]
        .filter(Boolean)
        .join("\n");
}
export function formatInstrument(i) {
    return [
        `Instrument ${i.id}`,
        i.scheme ? `Scheme: ${i.scheme}` : "",
        i.last4 ? `Card: ****${i.last4}` : "",
        i.expiry_month && i.expiry_year ? `Expires: ${i.expiry_month}/${i.expiry_year}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatDispute(d) {
    return [
        `Dispute ${d.id}`,
        d.status ? `Status: ${d.status}` : "",
        d.category ? `Category: ${d.category}` : "",
        d.amount !== undefined ? `Amount: ${money(d.amount, d.currency)}` : "",
        d.payment_id ? `Payment: ${d.payment_id}` : "",
        d.received_on ? `Received: ${d.received_on}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
