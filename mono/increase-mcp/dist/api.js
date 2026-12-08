/**
 * Increase API client.
 *
 * Every monetary amount in the Increase API is an integer number of cents —
 * never a float. Formatters print both the raw cents and a dollar string so a
 * caller can never mistake 2500 for $2500.
 */
export class IncreaseError extends Error {
    constructor(message) {
        super(message);
        this.name = "IncreaseError";
    }
}
export function baseUrl() {
    const raw = process.env.INCREASE_BASE_URL?.trim();
    const base = raw && raw !== "" ? raw : "https://api.increase.com";
    return base.replace(/\/+$/, "");
}
function apiKey() {
    const key = process.env.INCREASE_API_KEY?.trim();
    if (!key) {
        throw new IncreaseError("INCREASE_API_KEY is not set. Create an API key in the Increase dashboard (https://dashboard.increase.com) and export it, e.g. INCREASE_API_KEY=production_xxx. Use INCREASE_BASE_URL=https://sandbox.increase.com for sandbox keys.");
    }
    return key;
}
/* ------------------------------------------------------------------ */
/* Narrowing helpers — no `any` anywhere                               */
/* ------------------------------------------------------------------ */
function asObj(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) ? v : undefined;
}
function asArr(v) {
    return Array.isArray(v) ? v : [];
}
function field(obj, key) {
    return asObj(obj)?.[key];
}
function str(v) {
    return typeof v === "string" && v !== "" ? v : undefined;
}
function num(v) {
    return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}
function pick(obj, ...keys) {
    for (const key of keys) {
        const value = field(obj, key);
        if (value !== undefined && value !== null)
            return value;
    }
    return undefined;
}
function firstStr(obj, ...keys) {
    for (const key of keys) {
        const value = str(field(obj, key));
        if (value)
            return value;
    }
    return undefined;
}
function firstNum(obj, ...keys) {
    for (const key of keys) {
        const value = num(field(obj, key));
        if (value !== undefined)
            return value;
    }
    return undefined;
}
/* ------------------------------------------------------------------ */
/* Parsers                                                             */
/* ------------------------------------------------------------------ */
function parseAccount(v) {
    return {
        id: str(field(v, "id")),
        accountNumber: firstStr(v, "account_number", "accountNumber"),
        name: str(field(v, "name")),
        status: str(field(v, "status")),
        currency: str(field(v, "currency")),
        balance: firstNum(v, "balance"),
        availableBalance: firstNum(v, "available_balance", "availableBalance"),
        type: str(field(v, "type")),
        createdAt: firstStr(v, "created_at", "createdAt"),
    };
}
function parseAccountNumber(v) {
    return {
        id: str(field(v, "id")),
        accountId: firstStr(v, "account_id", "accountId"),
        accountNumber: firstStr(v, "account_number", "accountNumber"),
        routingNumber: firstStr(v, "routing_number", "routingNumber"),
        status: str(field(v, "status")),
        inboundChecks: firstStr(v, "inbound_checks", "inboundChecks"),
        createdAt: firstStr(v, "created_at", "createdAt"),
    };
}
function parseTransaction(v) {
    const created = firstStr(v, "created_at", "createdAt");
    return {
        id: str(field(v, "id")),
        accountId: firstStr(v, "account_id", "accountId"),
        amount: firstNum(v, "amount"),
        currency: str(field(v, "currency")),
        description: str(field(v, "description")),
        type: str(field(v, "type")),
        route: str(field(v, "route")),
        createdAt: created,
        created_at: created,
    };
}
function parseTransferBase(v) {
    const created = firstStr(v, "created_at", "createdAt");
    return {
        id: str(field(v, "id")),
        accountId: firstStr(v, "account_id", "accountId"),
        amount: firstNum(v, "amount"),
        currency: str(field(v, "currency")),
        status: str(field(v, "status")),
        description: str(field(v, "description")),
        createdAt: created,
        createdAtRaw: created,
    };
}
function parseAchTransfer(v) {
    return {
        ...parseTransferBase(v),
        statementDescriptor: firstStr(v, "statement_descriptor", "statementDescriptor"),
        destinationAccountId: firstStr(v, "destination_account_id", "destinationAccountId"),
    };
}
function parseWireTransfer(v) {
    return {
        ...parseTransferBase(v),
        beneficiaryName: firstStr(v, "beneficiary_name", "beneficiaryName"),
        imad: str(field(v, "imad")),
    };
}
function parseCheckTransfer(v) {
    return {
        ...parseTransferBase(v),
        checkNumber: firstStr(v, "check_number", "checkNumber"),
        mailingAddress: firstStr(v, "mailing_address", "mailingAddress"),
    };
}
function parseCard(v) {
    return {
        id: str(field(v, "id")),
        accountId: firstStr(v, "account_id", "accountId"),
        status: str(field(v, "status")),
        type: str(field(v, "type")),
        last4: firstStr(v, "last4"),
        description: str(field(v, "description")),
        createdAt: firstStr(v, "created_at", "createdAt"),
    };
}
function parseEntity(v) {
    return {
        id: str(field(v, "id")),
        name: str(field(v, "name")),
        entityType: firstStr(v, "entity_type", "entityType", "structure"),
        status: str(field(v, "status")),
        email: str(field(v, "email")),
        createdAt: firstStr(v, "created_at", "createdAt"),
    };
}
function parseLimit(v) {
    return {
        id: str(field(v, "id")),
        name: str(field(v, "name")),
        type: str(field(v, "type")),
        amount: firstNum(v, "amount"),
        interval: str(field(v, "interval")),
        status: str(field(v, "status")),
    };
}
function parseRoutingNumber(v) {
    return {
        routingNumber: firstStr(v, "routing_number", "routingNumber"),
        name: str(field(v, "name")),
        fundsTransfer: firstStr(v, "funds_transfer", "fundsTransfer"),
    };
}
function parseEvent(v) {
    return {
        id: str(field(v, "id")),
        type: str(field(v, "type")),
        createdAt: firstStr(v, "created_at", "createdAt"),
        associatedObjectId: firstStr(v, "associated_object_id", "associatedObjectId"),
        category: str(field(v, "category")),
    };
}
function parseAccountStatement(v) {
    return {
        id: str(field(v, "id")),
        accountId: firstStr(v, "account_id", "accountId"),
        statementPeriodStart: firstStr(v, "statement_period_start", "statementPeriodStart"),
        statementPeriodEnd: firstStr(v, "statement_period_end", "statementPeriodEnd"),
        createdAt: firstStr(v, "created_at", "createdAt"),
    };
}
function parsePaged(payload, parse) {
    return {
        data: asArr(pick(payload, "data", "items", "results")).map(parse),
        nextCursor: firstStr(payload, "next_cursor", "nextCursor"),
    };
}
function buildQuery(url, query) {
    if (!query)
        return;
    if (query.limit !== undefined)
        url.searchParams.set("limit", String(query.limit));
    if (query.cursor)
        url.searchParams.set("cursor", query.cursor);
    if (query.created_at) {
        const filter = query.created_at;
        if (filter.greater_than)
            url.searchParams.set("created_at.greater_than", filter.greater_than);
        if (filter.less_than)
            url.searchParams.set("created_at.less_than", filter.less_than);
    }
}
function errorDetail(raw, statusText) {
    const trimmed = raw.trim();
    if (trimmed === "")
        return statusText;
    try {
        const body = asObj(JSON.parse(trimmed));
        const message = firstStr(body, "message", "detail", "error");
        if (message)
            return firstLine(message);
        const errors = asArr(field(body, "errors"));
        const parts = [];
        for (const item of errors) {
            const text = firstStr(item, "message", "detail", "reason");
            if (text)
                parts.push(text);
        }
        if (parts.length > 0)
            return firstLine(parts.join("; "));
    }
    catch {
        // Not JSON — fall through to the raw text.
    }
    return firstLine(trimmed);
}
function firstLine(text) {
    const line = text.split("\n")[0].trim();
    return line.length > 200 ? `${line.slice(0, 200)}…` : line;
}
async function request(method, path, opts = {}) {
    const url = new URL(`${baseUrl()}${path}`);
    buildQuery(url, opts.query);
    const headers = {
        Authorization: `Bearer ${apiKey()}`,
        Accept: "application/json",
    };
    if (opts.body !== undefined)
        headers["Content-Type"] = "application/json";
    if (opts.idempotencyKey)
        headers["idempotency_key"] = opts.idempotencyKey;
    let res;
    try {
        res = await fetch(url, {
            method,
            headers,
            body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
            signal: AbortSignal.timeout(25000),
        });
    }
    catch (e) {
        const detail = e instanceof Error ? e.message : String(e);
        throw new IncreaseError(`Cannot reach Increase at ${baseUrl()}: ${detail}`);
    }
    const raw = await res.text();
    if (!res.ok) {
        throw new IncreaseError(`Increase ${res.status} on ${method} ${path}: ${errorDetail(raw, res.statusText)}`);
    }
    if (raw.trim() === "")
        return {};
    try {
        return JSON.parse(raw);
    }
    catch {
        throw new IncreaseError(`Increase returned non-JSON on ${method} ${path}: ${firstLine(raw)}`);
    }
}
function enc(id) {
    return encodeURIComponent(id);
}
/* ------------------------------------------------------------------ */
/* Accounts                                                            */
/* ------------------------------------------------------------------ */
export async function listAccounts(query) {
    return parsePaged(await request("GET", "/accounts", { query }), parseAccount);
}
export async function createAccount(body, idempotencyKey) {
    return parseAccount(await request("POST", "/accounts", { body, idempotencyKey }));
}
export async function getAccount(accountId) {
    return parseAccount(await request("GET", `/accounts/${enc(accountId)}`));
}
export async function updateAccount(accountId, body) {
    return parseAccount(await request("PATCH", `/accounts/${enc(accountId)}`, { body }));
}
export async function listAccountNumbers(query) {
    return parsePaged(await request("GET", "/account_numbers", { query }), parseAccountNumber);
}
export async function createAccountNumber(body, idempotencyKey) {
    return parseAccountNumber(await request("POST", "/account_numbers", { body, idempotencyKey }));
}
export async function getAccountNumber(accountNumberId) {
    return parseAccountNumber(await request("GET", `/account_numbers/${enc(accountNumberId)}`));
}
/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */
export async function listTransactions(query) {
    return parsePaged(await request("GET", "/transactions", { query }), parseTransaction);
}
export async function getTransaction(transactionId) {
    return parseTransaction(await request("GET", `/transactions/${enc(transactionId)}`));
}
export async function listPendingTransactions(query) {
    return parsePaged(await request("GET", "/pending_transactions", { query }), parseTransaction);
}
export async function listDeclinedTransactions(query) {
    return parsePaged(await request("GET", "/declined_transactions", { query }), parseTransaction);
}
/* ------------------------------------------------------------------ */
/* ACH                                                                 */
/* ------------------------------------------------------------------ */
export async function listAchTransfers(query) {
    return parsePaged(await request("GET", "/ach_transfers", { query }), parseAchTransfer);
}
export async function createAchTransfer(body, idempotencyKey) {
    return parseAchTransfer(await request("POST", "/ach_transfers", { body, idempotencyKey }));
}
export async function getAchTransfer(id) {
    return parseAchTransfer(await request("GET", `/ach_transfers/${enc(id)}`));
}
export async function approveAchTransfer(id) {
    return parseAchTransfer(await request("POST", `/ach_transfers/${enc(id)}/approve`, { body: {} }));
}
export async function cancelAchTransfer(id) {
    return parseAchTransfer(await request("POST", `/ach_transfers/${enc(id)}/cancel`, { body: {} }));
}
/* ------------------------------------------------------------------ */
/* Wires                                                               */
/* ------------------------------------------------------------------ */
export async function listWireTransfers(query) {
    return parsePaged(await request("GET", "/wire_transfers", { query }), parseWireTransfer);
}
export async function createWireTransfer(body, idempotencyKey) {
    return parseWireTransfer(await request("POST", "/wire_transfers", { body, idempotencyKey }));
}
export async function getWireTransfer(id) {
    return parseWireTransfer(await request("GET", `/wire_transfers/${enc(id)}`));
}
export async function approveWireTransfer(id) {
    return parseWireTransfer(await request("POST", `/wire_transfers/${enc(id)}/approve`, { body: {} }));
}
export async function cancelWireTransfer(id) {
    return parseWireTransfer(await request("POST", `/wire_transfers/${enc(id)}/cancel`, { body: {} }));
}
/* ------------------------------------------------------------------ */
/* Checks                                                              */
/* ------------------------------------------------------------------ */
export async function listCheckTransfers(query) {
    return parsePaged(await request("GET", "/check_transfers", { query }), parseCheckTransfer);
}
export async function createCheckTransfer(body, idempotencyKey) {
    return parseCheckTransfer(await request("POST", "/check_transfers", { body, idempotencyKey }));
}
export async function getCheckTransfer(id) {
    return parseCheckTransfer(await request("GET", `/check_transfers/${enc(id)}`));
}
export async function stopCheckPayment(id) {
    return parseCheckTransfer(await request("POST", `/check_transfers/${enc(id)}/stop_payment`, { body: {} }));
}
/* ------------------------------------------------------------------ */
/* Cards, entities, limits, references                                 */
/* ------------------------------------------------------------------ */
export async function listCards(query) {
    return parsePaged(await request("GET", "/cards", { query }), parseCard);
}
export async function createCard(body, idempotencyKey) {
    return parseCard(await request("POST", "/cards", { body, idempotencyKey }));
}
export async function getCard(cardId) {
    return parseCard(await request("GET", `/cards/${enc(cardId)}`));
}
export async function updateCard(cardId, body) {
    return parseCard(await request("PATCH", `/cards/${enc(cardId)}`, { body }));
}
export async function listEntities(query) {
    return parsePaged(await request("GET", "/entities", { query }), parseEntity);
}
export async function createEntity(body, idempotencyKey) {
    return parseEntity(await request("POST", "/entities", { body, idempotencyKey }));
}
export async function getEntity(entityId) {
    return parseEntity(await request("GET", `/entities/${enc(entityId)}`));
}
export async function listLimits(query) {
    return parsePaged(await request("GET", "/limits", { query }), parseLimit);
}
export async function getLimit(limitId) {
    return parseLimit(await request("GET", `/limits/${enc(limitId)}`));
}
export async function listRoutingNumbers(query) {
    return parsePaged(await request("GET", "/routing_numbers", { query }), parseRoutingNumber);
}
export async function listEvents(query) {
    return parsePaged(await request("GET", "/events", { query }), parseEvent);
}
export async function listAccountStatements(query) {
    return parsePaged(await request("GET", "/account_statements", { query }), parseAccountStatement);
}
/* ------------------------------------------------------------------ */
/* Formatters                                                          */
/* ------------------------------------------------------------------ */
/** Increase uses integer cents; never divide by 100 without saying so. */
export function formatCents(cents) {
    if (cents === undefined)
        return "unknown amount";
    const sign = cents < 0 ? "-" : "";
    const abs = Math.abs(cents);
    const dollars = Math.floor(abs / 100);
    const remainder = String(abs % 100).padStart(2, "0");
    return `${sign}$${dollars.toLocaleString("en-US")}.${remainder} (${cents} cents)`;
}
function or(value, fallback = "—") {
    return value === undefined ? fallback : String(value);
}
export function formatAccount(a) {
    return [
        `Account ${or(a.id)}`,
        `  name: ${or(a.name)}`,
        `  status: ${or(a.status)} · currency: ${or(a.currency)}`,
        `  account number: ${or(a.accountNumber)}`,
        `  balance: ${formatCents(a.balance)} · available: ${formatCents(a.availableBalance)}`,
        `  created: ${or(a.createdAt)}`,
    ].join("\n");
}
export function formatAccountNumber(a) {
    return [
        `Account number ${or(a.id)}`,
        `  account: ${or(a.accountId)}`,
        `  number: ${or(a.accountNumber)} · routing: ${or(a.routingNumber)}`,
        `  status: ${or(a.status)} · inbound checks: ${or(a.inboundChecks)}`,
    ].join("\n");
}
export function formatTransaction(t) {
    return [
        `Transaction ${or(t.id)}`,
        `  ${formatCents(t.amount)} · ${or(t.currency)}`,
        `  type: ${or(t.type)} · route: ${or(t.route)}`,
        `  account: ${or(t.accountId)}`,
        `  ${or(t.description)}`,
        `  ${or(t.createdAt)}`,
    ].join("\n");
}
export function formatTransfer(t, kind) {
    return [
        `${kind} ${or(t.id)}`,
        `  ${formatCents(t.amount)} · ${or(t.currency)} · status: ${or(t.status)}`,
        `  account: ${or(t.accountId)}`,
        `  ${or(t.description)}`,
        `  created: ${or(t.createdAt)}`,
    ].join("\n");
}
export function formatCard(c) {
    return [
        `Card ${or(c.id)}`,
        `  •••• ${or(c.last4)} · ${or(c.type)} · ${or(c.status)}`,
        `  account: ${or(c.accountId)}`,
        `  ${or(c.description)}`,
    ].join("\n");
}
export function formatEntity(e) {
    return [
        `Entity ${or(e.id)}`,
        `  ${or(e.name)} · ${or(e.entityType)} · ${or(e.status)}`,
        `  email: ${or(e.email)}`,
    ].join("\n");
}
export function formatLimit(l) {
    return [
        `Limit ${or(l.id)}`,
        `  ${or(l.name)} · ${or(l.type)} · ${or(l.interval)}`,
        `  amount: ${formatCents(l.amount)} · status: ${or(l.status)}`,
    ].join("\n");
}
export function formatRoutingNumber(r) {
    return `${or(r.routingNumber)} · ${or(r.name)} · funds transfer: ${or(r.fundsTransfer)}`;
}
export function formatEvent(e) {
    return `${or(e.createdAt)} · ${or(e.type)} · object ${or(e.associatedObjectId)} · ${or(e.category)}`;
}
export function formatStatement(s) {
    return [
        `Statement ${or(s.id)}`,
        `  account: ${or(s.accountId)}`,
        `  period: ${or(s.statementPeriodStart)} → ${or(s.statementPeriodEnd)}`,
    ].join("\n");
}
export function formatList(page, format, empty) {
    if (page.data.length === 0)
        return empty;
    const body = page.data.map((item, index) => `${index + 1}. ${format(item)}`).join("\n");
    const cursor = page.nextCursor ? `\n\nnext_cursor: ${page.nextCursor}` : "";
    return `${page.data.length} result(s)\n\n${body}${cursor}`;
}
