/**
 * Digi-Key API v4 client.
 *
 * Auth is OAuth2 client-credentials. The bearer token is fetched once and
 * cached in memory until shortly before it expires. Product calls need both
 * the bearer token and the X-DIGIKEY-Client-Id header.
 *
 * Pricing comes back in the account's customer currency, so numbers are not
 * necessarily USD.
 */
const BASE = "https://api.digikey.com";
const TOKEN_URL = `${BASE}/v1/oauth2/token`;
export class DigiKeyError extends Error {
}
let cached = null;
function credentials() {
    const id = process.env.DIGIKEY_CLIENT_ID;
    const secret = process.env.DIGIKEY_CLIENT_SECRET;
    if (!id)
        throw new DigiKeyError("Missing DIGIKEY_CLIENT_ID environment variable");
    if (!secret)
        throw new DigiKeyError("Missing DIGIKEY_CLIENT_SECRET environment variable");
    return { id, secret };
}
export async function getToken() {
    if (cached && cached.expiresAt > Date.now())
        return cached.token;
    const { id, secret } = credentials();
    const form = new URLSearchParams({
        grant_type: "client_credentials",
        client_id: id,
        client_secret: secret,
    });
    const res = await fetch(TOKEN_URL, {
        method: "POST",
        headers: {
            "content-type": "application/x-www-form-urlencoded",
            accept: "application/json",
        },
        body: form.toString(),
        signal: AbortSignal.timeout(25000),
    });
    const text = await res.text();
    let data = {};
    try {
        data = JSON.parse(text);
    }
    catch {
        throw new DigiKeyError(`Digi-Key token endpoint returned ${res.status} and no JSON`);
    }
    if (!res.ok || !data.access_token) {
        const reason = data.error_description ?? data.error ?? "no access_token in response";
        throw new DigiKeyError(`Digi-Key auth failed (${res.status}): ${reason}`);
    }
    const ttlMs = (data.expires_in ?? 600) * 1000;
    const usableMs = Math.max(ttlMs - 60000, 30000);
    cached = { token: data.access_token, expiresAt: Date.now() + usableMs };
    return cached.token;
}
async function call(path, method, body) {
    const { id } = credentials();
    const token = await getToken();
    const res = await fetch(`${BASE}${path}`, {
        method,
        headers: {
            authorization: `Bearer ${token}`,
            "X-DIGIKEY-Client-Id": id,
            "content-type": "application/json",
            accept: "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(25000),
    });
    const text = await res.text();
    if (!res.ok) {
        let detail = text.slice(0, 300);
        try {
            const parsed = JSON.parse(text);
            const messages = (parsed.Errors ?? []).map((e) => e.Message).filter((m) => !!m);
            if (messages.length > 0)
                detail = messages.join("; ");
        }
        catch {
            // keep raw text
        }
        throw new DigiKeyError(`Digi-Key error ${res.status}: ${detail}`);
    }
    if (!text.trim())
        return {};
    return JSON.parse(text);
}
export async function searchKeywords(keywords, limit = 10, offset = 0) {
    return call("/products/v4/search/keyword", "POST", {
        Keywords: keywords,
        RecordCount: Math.min(Math.max(limit, 1), 50),
        RecordStartPosition: Math.max(offset, 0),
    });
}
export async function getProductDetails(productNumber) {
    return call(`/products/v4/search/${encodeURIComponent(productNumber)}/productdetails`, "POST", {});
}
export async function getPricing(productNumber, quantity) {
    const body = {};
    if (quantity !== undefined)
        body.Quantity = quantity;
    return call(`/products/v4/search/${encodeURIComponent(productNumber)}/pricing`, "POST", body);
}
export async function getAssociatedProducts(productNumber) {
    return call(`/products/v4/search/${encodeURIComponent(productNumber)}/associatedproducts`, "POST", {});
}
export async function getMedia(productNumber) {
    return call(`/products/v4/search/${encodeURIComponent(productNumber)}/media`, "POST", {});
}
export async function getCategories() {
    return call("/products/v4/categories", "GET");
}
export function formatProduct(p, index) {
    const lines = [];
    const head = p.ManufacturerProductNumber ?? "(unknown part)";
    const maker = p.Manufacturer?.Name ? ` — ${p.Manufacturer.Name}` : "";
    lines.push(`${index !== undefined ? `${index + 1}. ` : ""}${head}${maker}`);
    if (p.Description?.ProductDescription)
        lines.push(p.Description.ProductDescription);
    else if (p.Description?.DetailedDescription)
        lines.push(p.Description.DetailedDescription);
    if (p.Category?.Name)
        lines.push(`Category: ${p.Category.Name}`);
    if (p.Status?.Status)
        lines.push(`Status: ${p.Status.Status}`);
    for (const v of p.ProductVariations ?? []) {
        const dk = v.DigiKeyProductNumber ?? "?";
        const pkg = v.PackageType?.Name ? ` (${v.PackageType.Name})` : "";
        const stock = v.QuantityAvailableforPackageType;
        const moq = v.MinimumOrderQuantity;
        const prices = (v.StandardPricing ?? [])
            .slice(0, 3)
            .map((s) => `${s.BreakQuantity ?? "?"}+ @ ${s.UnitPrice ?? "?"}`)
            .join(", ");
        lines.push(`  ${dk}${pkg}${stock !== undefined ? ` | stock ${stock}` : ""}${moq !== undefined ? ` | MOQ ${moq}` : ""}${prices ? ` | ${prices}` : ""}`);
    }
    if (p.DatasheetUrl)
        lines.push(`Datasheet: ${p.DatasheetUrl}`);
    return lines.join("\n");
}
export function formatPricing(p) {
    const lines = [];
    lines.push(`${p.ManufacturerProductNumber ?? "(unknown part)"}${p.Manufacturer?.Name ? ` — ${p.Manufacturer.Name}` : ""}`);
    if (p.QuantityAvailable !== undefined)
        lines.push(`Total available: ${p.QuantityAvailable}`);
    if (p.ManufacturerLeadWeeks)
        lines.push(`Manufacturer lead time: ${p.ManufacturerLeadWeeks} weeks`);
    for (const v of p.ProductVariations ?? []) {
        lines.push(`  ${v.DigiKeyProductNumber ?? "?"} ${v.PackageType?.Name ? `(${v.PackageType.Name})` : ""}`);
        lines.push(`    available: ${v.QuantityAvailableforPackageType ?? "?"}, MOQ: ${v.MinimumOrderQuantity ?? "?"}`);
        for (const tier of v.StandardPricing ?? []) {
            lines.push(`    ${tier.BreakQuantity ?? "?"}+  ${tier.UnitPrice ?? "?"} each`);
        }
    }
    return lines.join("\n");
}
export function formatMedia(m) {
    const items = m.ProductMedia ?? [];
    if (items.length === 0)
        return "No media for this part.";
    return items
        .map((i, n) => `${n + 1}. ${i.Title ?? i.MediaType ?? "media"} — ${i.Url ?? i.ThumbnailUrl ?? "no url"}`)
        .join("\n");
}
export function formatCategories(c) {
    const items = c.Categories ?? [];
    if (items.length === 0)
        return "No categories returned.";
    return items
        .map((cat) => {
        const kids = (cat.ChildCategories ?? []).map((k) => k.Name).filter(Boolean);
        const count = cat.ProductCount !== undefined ? ` (${cat.ProductCount} products)` : "";
        return `• ${cat.Name ?? cat.CategoryId ?? "category"}${count}${kids.length ? `\n    ${kids.join(", ")}` : ""}`;
    })
        .join("\n");
}
