/**
 * Australia Post Shipping & Tracking client.
 *
 * Auth is a single `AUTH-KEY` header holding the API key from the
 * Australia Post developer portal. All endpoints are JSON.
 *
 * Note on units: weights are kilograms, dimensions are centimetres,
 * and every monetary value is in AUD.
 */
const BASE = "https://digitalapi.auspost.com.au";
export class AusPostError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.name = "AusPostError";
        this.status = status;
    }
}
function apiKey() {
    const key = process.env.AUSPOST_API_KEY;
    if (!key) {
        throw new AusPostError("Missing AUSPOST_API_KEY. Create a free key at https://developers.auspost.com.au and set it in the environment.");
    }
    return key;
}
function errorMessage(body) {
    try {
        const parsed = JSON.parse(body);
        const first = parsed.errors?.[0];
        if (first?.message)
            return first.code ? `${first.code}: ${first.message}` : first.message;
    }
    catch {
        /* body was not JSON, fall through to the raw text */
    }
    const trimmed = body.trim();
    return trimmed.length > 300 ? `${trimmed.slice(0, 300)}...` : trimmed;
}
async function request(path, init = {}) {
    const res = await fetch(`${BASE}${path}`, {
        ...init,
        headers: {
            "AUTH-KEY": apiKey(),
            Accept: "application/json",
            "Content-Type": "application/json",
            ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(20000),
    });
    const body = await res.text();
    if (!res.ok) {
        throw new AusPostError(`Australia Post error ${res.status} for ${path}: ${errorMessage(body)}`, res.status);
    }
    if (!body)
        return {};
    try {
        return JSON.parse(body);
    }
    catch {
        throw new AusPostError(`Australia Post returned non-JSON for ${path}`);
    }
}
function query(params) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "")
            search.set(key, String(value));
    }
    const qs = search.toString();
    return qs ? `?${qs}` : "";
}
/* ----------------------------------------------------------- operations */
export function trackItems(trackingIds) {
    if (trackingIds.length === 0)
        throw new AusPostError("Provide at least one tracking id.");
    return request(`/shipping/v1/track${query({ tracking_ids: trackingIds.join(",") })}`);
}
export function createOrder(payload) {
    return request("/shipping/v1/orders", { method: "POST", body: JSON.stringify(payload) });
}
export function listOrders(params = {}) {
    return request(`/shipping/v1/orders${query({ page: params.page, per_page: params.perPage, status: params.status })}`);
}
export function getOrder(orderId) {
    return request(`/shipping/v1/orders/${encodeURIComponent(orderId)}`);
}
export function getOrderSummary(orderId) {
    return request(`/shipping/v1/orders/${encodeURIComponent(orderId)}/summary`);
}
export function cancelOrder(orderId) {
    return request(`/shipping/v1/orders/${encodeURIComponent(orderId)}`, { method: "DELETE" });
}
export function createLabel(payload) {
    return request("/shipping/v1/labels", { method: "POST", body: JSON.stringify(payload) });
}
export function listLabels(params = {}) {
    return request(`/shipping/v1/labels${query({ page: params.page, per_page: params.perPage })}`);
}
export function getLabel(labelId) {
    return request(`/shipping/v1/labels/${encodeURIComponent(labelId)}`);
}
export function getLabelDetails(labelId) {
    return request(`/shipping/v1/labels/${encodeURIComponent(labelId)}/details`);
}
export function createOrderLabels(orderId, payload = {}) {
    return request(`/shipping/v1/orders/${encodeURIComponent(orderId)}/labels`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
function parcelQuery(input) {
    return query({
        from_postcode: input.fromPostcode,
        to_postcode: input.toPostcode,
        length: input.length,
        width: input.width,
        height: input.height,
        weight: input.weight,
    });
}
export function listDomesticServices(input) {
    return request(`/postage/parcel/domestic/service.json${parcelQuery(input)}`);
}
export function calculateDomesticPostage(input) {
    return request(`/postage/parcel/domestic/calculate.json${parcelQuery(input)}${parcelQuery(input) ? "&" : "?"}service_code=${encodeURIComponent(input.serviceCode)}`);
}
/* ----------------------------------------------------------- formatting */
function fallback(value) {
    return JSON.stringify(value, null, 2);
}
export function formatTracking(response) {
    const results = response.tracking_results;
    if (!results || results.length === 0) {
        return `No tracking data returned.\n${fallback(response)}`;
    }
    return results
        .map((result) => {
        const lines = [`Tracking ${result.tracking_id ?? "unknown"} — ${result.status ?? "status unknown"}`];
        for (const article of result.articles ?? []) {
            lines.push(`  Article ${article.article_id ?? "unknown"}: ${article.article_status ?? "status unknown"}`);
            for (const event of (article.events ?? []).slice(0, 10)) {
                const when = event.date_time ? `${event.date_time} ` : "";
                const where = event.location ? ` (${event.location})` : "";
                lines.push(`    - ${when}${event.description ?? event.status ?? "event"}${where}`);
            }
        }
        return lines.join("\n");
    })
        .join("\n\n");
}
export function formatOrder(order) {
    if (!order.order_id)
        return fallback(order);
    return [
        `Order ${order.order_id}`,
        `Status: ${order.order_status ?? "unknown"}`,
        order.order_reference ? `Reference: ${order.order_reference}` : "",
        order.customer_reference ? `Customer ref: ${order.customer_reference}` : "",
        order.created_at ? `Created: ${order.created_at}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatOrderList(list) {
    const orders = list.orders ?? [];
    if (orders.length === 0)
        return `No orders returned.\n${fallback(list)}`;
    return [`${orders.length} order(s):`, ...orders.map((o, i) => `${i + 1}. ${o.order_id ?? "unknown"} — ${o.order_status ?? "unknown"}`)].join("\n");
}
export function formatLabel(label) {
    if (!label.label_id)
        return fallback(label);
    return [
        `Label ${label.label_id}`,
        `Status: ${label.label_status ?? "unknown"}`,
        label.order_id ? `Order: ${label.order_id}` : "",
        label.tracking_id ? `Tracking: ${label.tracking_id}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export function formatServices(response) {
    const services = response.services ?? [];
    if (services.length === 0)
        return `No services returned.\n${fallback(response)}`;
    return [
        `${services.length} domestic service(s):`,
        ...services.map((s) => `- ${s.code ?? "?"} ${s.name ?? ""} — $${s.price ?? "?"}`),
    ].join("\n");
}
export function formatQuote(quote) {
    const result = quote.postage_result;
    if (!result)
        return fallback(quote);
    const lines = [
        `Service: ${result.service ?? "unknown"}`,
        `Total: $${result.total_cost ?? "?"}`,
        result.delivery_time ? `Delivery: ${result.delivery_time}` : "",
    ].filter(Boolean);
    for (const [name, value] of Object.entries(result.costs ?? {})) {
        lines.push(`  ${name}: $${value}`);
    }
    return lines.join("\n");
}
