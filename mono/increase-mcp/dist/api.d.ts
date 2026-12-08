/**
 * Increase API client.
 *
 * Every monetary amount in the Increase API is an integer number of cents —
 * never a float. Formatters print both the raw cents and a dollar string so a
 * caller can never mistake 2500 for $2500.
 */
export declare class IncreaseError extends Error {
    constructor(message: string);
}
export declare function baseUrl(): string;
export interface Account {
    id?: string;
    accountNumber?: string;
    name?: string;
    status?: string;
    currency?: string;
    balance?: number;
    availableBalance?: number;
    type?: string;
    createdAt?: string;
}
export interface AccountNumber {
    id?: string;
    accountId?: string;
    accountNumber?: string;
    routingNumber?: string;
    status?: string;
    inboundChecks?: string;
    createdAt?: string;
}
export interface Transaction {
    id?: string;
    accountId?: string;
    amount?: number;
    currency?: string;
    description?: string;
    type?: string;
    route?: string;
    createdAt?: string;
    created_at?: string;
}
export interface TransferBase {
    id?: string;
    accountId?: string;
    amount?: number;
    currency?: string;
    status?: string;
    description?: string;
    createdAt?: string;
    createdAtRaw?: string;
}
export type AchTransfer = TransferBase & {
    statementDescriptor?: string;
    destinationAccountId?: string;
};
export type WireTransfer = TransferBase & {
    beneficiaryName?: string;
    imad?: string;
};
export type CheckTransfer = TransferBase & {
    checkNumber?: string;
    mailingAddress?: string;
};
export interface Card {
    id?: string;
    accountId?: string;
    status?: string;
    type?: string;
    last4?: string;
    description?: string;
    createdAt?: string;
}
export interface Entity {
    id?: string;
    name?: string;
    entityType?: string;
    status?: string;
    email?: string;
    createdAt?: string;
}
export interface Limit {
    id?: string;
    name?: string;
    type?: string;
    amount?: number;
    interval?: string;
    status?: string;
}
export interface RoutingNumber {
    routingNumber?: string;
    name?: string;
    fundsTransfer?: string;
}
export interface Event {
    id?: string;
    type?: string;
    createdAt?: string;
    associatedObjectId?: string;
    category?: string;
}
export interface AccountStatement {
    id?: string;
    accountId?: string;
    statementPeriodStart?: string;
    statementPeriodEnd?: string;
    createdAt?: string;
}
export interface Paged<T> {
    data: T[];
    nextCursor?: string;
}
export interface Query {
    limit?: number;
    cursor?: string;
    created_at?: Record<string, string>;
}
export declare function listAccounts(query?: Query): Promise<Paged<Account>>;
export declare function createAccount(body: unknown, idempotencyKey?: string): Promise<Account>;
export declare function getAccount(accountId: string): Promise<Account>;
export declare function updateAccount(accountId: string, body: unknown): Promise<Account>;
export declare function listAccountNumbers(query?: Query): Promise<Paged<AccountNumber>>;
export declare function createAccountNumber(body: unknown, idempotencyKey?: string): Promise<AccountNumber>;
export declare function getAccountNumber(accountNumberId: string): Promise<AccountNumber>;
export declare function listTransactions(query?: Query): Promise<Paged<Transaction>>;
export declare function getTransaction(transactionId: string): Promise<Transaction>;
export declare function listPendingTransactions(query?: Query): Promise<Paged<Transaction>>;
export declare function listDeclinedTransactions(query?: Query): Promise<Paged<Transaction>>;
export declare function listAchTransfers(query?: Query): Promise<Paged<AchTransfer>>;
export declare function createAchTransfer(body: unknown, idempotencyKey?: string): Promise<AchTransfer>;
export declare function getAchTransfer(id: string): Promise<AchTransfer>;
export declare function approveAchTransfer(id: string): Promise<AchTransfer>;
export declare function cancelAchTransfer(id: string): Promise<AchTransfer>;
export declare function listWireTransfers(query?: Query): Promise<Paged<WireTransfer>>;
export declare function createWireTransfer(body: unknown, idempotencyKey?: string): Promise<WireTransfer>;
export declare function getWireTransfer(id: string): Promise<WireTransfer>;
export declare function approveWireTransfer(id: string): Promise<WireTransfer>;
export declare function cancelWireTransfer(id: string): Promise<WireTransfer>;
export declare function listCheckTransfers(query?: Query): Promise<Paged<CheckTransfer>>;
export declare function createCheckTransfer(body: unknown, idempotencyKey?: string): Promise<CheckTransfer>;
export declare function getCheckTransfer(id: string): Promise<CheckTransfer>;
export declare function stopCheckPayment(id: string): Promise<CheckTransfer>;
export declare function listCards(query?: Query): Promise<Paged<Card>>;
export declare function createCard(body: unknown, idempotencyKey?: string): Promise<Card>;
export declare function getCard(cardId: string): Promise<Card>;
export declare function updateCard(cardId: string, body: unknown): Promise<Card>;
export declare function listEntities(query?: Query): Promise<Paged<Entity>>;
export declare function createEntity(body: unknown, idempotencyKey?: string): Promise<Entity>;
export declare function getEntity(entityId: string): Promise<Entity>;
export declare function listLimits(query?: Query): Promise<Paged<Limit>>;
export declare function getLimit(limitId: string): Promise<Limit>;
export declare function listRoutingNumbers(query?: Query): Promise<Paged<RoutingNumber>>;
export declare function listEvents(query?: Query): Promise<Paged<Event>>;
export declare function listAccountStatements(query?: Query): Promise<Paged<AccountStatement>>;
/** Increase uses integer cents; never divide by 100 without saying so. */
export declare function formatCents(cents: number | undefined): string;
export declare function formatAccount(a: Account): string;
export declare function formatAccountNumber(a: AccountNumber): string;
export declare function formatTransaction(t: Transaction): string;
export declare function formatTransfer(t: TransferBase, kind: string): string;
export declare function formatCard(c: Card): string;
export declare function formatEntity(e: Entity): string;
export declare function formatLimit(l: Limit): string;
export declare function formatRoutingNumber(r: RoutingNumber): string;
export declare function formatEvent(e: Event): string;
export declare function formatStatement(s: AccountStatement): string;
export declare function formatList<T>(page: Paged<T>, format: (item: T) => string, empty: string): string;
