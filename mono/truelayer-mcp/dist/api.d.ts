export declare class TlError extends Error {
}
export interface Provider {
    display_name?: string;
}
export interface Account {
    account_id: string;
    account_type?: string;
    display_name?: string;
    currency?: string;
    provider?: Provider;
    account_number?: {
        iban?: string;
        number?: string;
        sort_code?: string;
    };
}
export interface Balance {
    currency?: string;
    available?: number;
    current?: number;
    update_timestamp?: string;
}
export interface Transaction {
    transaction_id: string;
    timestamp?: string;
    description?: string;
    amount?: number;
    currency?: string;
    transaction_type?: string;
    transaction_category?: string;
    transaction_classification?: string[];
    merchant_name?: string;
    running_balance?: {
        amount?: number;
        currency?: string;
    };
}
export interface Card {
    account_id: string;
    card_type?: string;
    name_on_card?: string;
    display_name?: string;
    partial_card_number?: string;
    currency?: string;
    provider?: Provider;
}
export interface DirectDebit {
    direct_debit_id: string;
    name?: string;
    status?: string;
    currency?: string;
    previous_payment_amount?: number;
    previous_payment_timestamp?: string;
}
export interface StandingOrder {
    standing_order_id: string;
    reference?: string;
    status?: string;
    currency?: string;
    frequency?: string;
    next_payment_date?: string;
    next_payment_amount?: number;
    beneficiary?: {
        name?: string;
    };
}
export interface Payment {
    id: string;
    status?: string;
    currency?: string;
    amount_in_minor?: number;
    reference?: string;
    created_at?: string;
    payment_method?: {
        type?: string;
        provider_id?: string;
        provider_selection?: {
            type?: string;
        };
    };
}
export interface MerchantAccount {
    merchant_account_id: string;
    currency?: string;
    account_holder_name?: string;
}
export interface Me {
    client_id?: string;
    client_name?: string;
    description?: string;
    logo_uri?: string;
    scopes?: string[];
    redirect_uris?: string[];
}
export declare function money(amount: number | undefined, currency: string | undefined): string;
export declare function getMe(): Promise<Me>;
export declare function listAccounts(): Promise<Account[]>;
export declare function getAccount(accountId: string): Promise<Account>;
export declare function getAccountBalance(accountId: string): Promise<Balance>;
export declare function listTransactions(accountId: string, from?: string, to?: string): Promise<Transaction[]>;
export declare function listPendingTransactions(accountId: string): Promise<Transaction[]>;
export declare function listCards(): Promise<Card[]>;
export declare function getCardBalance(cardId: string): Promise<Balance>;
export declare function listCardTransactions(cardId: string): Promise<Transaction[]>;
export declare function listDirectDebits(): Promise<DirectDebit[]>;
export declare function listStandingOrders(): Promise<StandingOrder[]>;
export interface CreatePaymentInput {
    amountInMinor: number;
    currency: string;
    reference?: string;
    userId?: string;
    merchantAccountId?: string;
    accountHolderName?: string;
}
export declare function createPayment(input: CreatePaymentInput): Promise<Payment>;
export declare function getPayment(paymentId: string): Promise<Payment>;
export declare function createRefund(paymentId: string, amountInMinor: number, reference?: string): Promise<Payment>;
export declare function listMerchantAccounts(): Promise<MerchantAccount[]>;
export declare function listMerchantAccountTransactions(merchantAccountId: string): Promise<Transaction[]>;
export declare function formatAccount(a: Account): string;
export declare function formatAccounts(accounts: Account[]): string;
export declare function formatBalance(b: Balance): string;
export declare function formatTransaction(t: Transaction): string;
export declare function formatTransactions(transactions: Transaction[]): string;
export declare function formatCard(c: Card): string;
export declare function formatCards(cards: Card[]): string;
export declare function formatDirectDebit(d: DirectDebit): string;
export declare function formatDirectDebits(items: DirectDebit[]): string;
export declare function formatStandingOrder(s: StandingOrder): string;
export declare function formatStandingOrders(items: StandingOrder[]): string;
export declare function formatPayment(p: Payment): string;
export declare function formatMerchantAccount(m: MerchantAccount): string;
export declare function formatMerchantAccounts(items: MerchantAccount[]): string;
export declare function formatMe(me: Me): string;
