/**
 * GoCardless client. REST API v2, documented at https://docs.gocardless.com.
 * Live and sandbox hosts are identical apart from the base URL. Every request
 * needs a Bearer access token and a pinned `GoCardless-Version` header.
 *
 * Amounts are always integers in the minor unit (pence, cents), never floats.
 */
export declare class GcError extends Error {
}
export interface GcLinks {
    [key: string]: string | undefined;
}
export interface Customer {
    id: string;
    email?: string;
    given_name?: string;
    family_name?: string;
    company_name?: string;
    country_code?: string;
    created_at?: string;
}
export interface Payment {
    id: string;
    amount: number;
    currency: string;
    status: string;
    description?: string;
    charge_date?: string;
    created_at?: string;
    links?: GcLinks;
}
export interface Refund {
    id: string;
    amount: number;
    currency: string;
    status?: string;
    created_at?: string;
    links?: GcLinks;
}
export interface Mandate {
    id: string;
    status: string;
    scheme?: string;
    created_at?: string;
    links?: GcLinks;
}
export interface Subscription {
    id: string;
    amount: number;
    currency: string;
    name?: string;
    status: string;
    interval_unit?: string;
    interval?: number;
    day_of_month?: number;
    created_at?: string;
    links?: GcLinks;
}
export interface Payout {
    id: string;
    amount: number;
    currency: string;
    status: string;
    arrival_date?: string;
    created_at?: string;
}
export interface Balance {
    id: string;
    amount: number;
    currency: string;
    name?: string;
    balance_type?: string;
}
export interface GcEvent {
    id: string;
    action: string;
    resource_type: string;
    created_at?: string;
    links?: GcLinks;
}
export declare function baseUrl(): string;
export declare function money(amount: number, currency: string): string;
export declare function listCustomers(limit: number): Promise<Customer[]>;
export declare function getCustomer(id: string): Promise<Customer>;
export interface CreateCustomerInput {
    email: string;
    given_name?: string;
    family_name?: string;
    address_line1?: string;
    city?: string;
    postal_code?: string;
    country_code?: string;
}
export declare function createCustomer(input: CreateCustomerInput): Promise<Customer>;
export declare function listPayments(limit: number, status?: string): Promise<Payment[]>;
export declare function getPayment(id: string): Promise<Payment>;
export interface CreatePaymentInput {
    amount: number;
    currency: string;
    mandate_id: string;
    description?: string;
    charge_date?: string;
    reference?: string;
}
export declare function createPayment(input: CreatePaymentInput): Promise<Payment>;
export declare function paymentAction(id: string, action: "cancel" | "retry"): Promise<Payment>;
export declare function listRefunds(limit: number): Promise<Refund[]>;
export declare function createRefund(paymentId: string, amount?: number, currency?: string): Promise<Refund>;
export declare function listMandates(limit: number): Promise<Mandate[]>;
export declare function getMandate(id: string): Promise<Mandate>;
export declare function mandateAction(id: string, action: "cancel" | "reinstate"): Promise<Mandate>;
export declare function listSubscriptions(limit: number): Promise<Subscription[]>;
export interface CreateSubscriptionInput {
    amount: number;
    currency: string;
    interval_unit: string;
    mandate_id: string;
    name?: string;
    count?: number;
}
export declare function createSubscription(input: CreateSubscriptionInput): Promise<Subscription>;
export declare function cancelSubscription(id: string): Promise<Subscription>;
export declare function listPayouts(limit: number): Promise<Payout[]>;
export declare function getBalance(id: string): Promise<Balance>;
export declare function listEvents(limit: number): Promise<GcEvent[]>;
export declare function formatCustomer(c: Customer, index?: number): string;
export declare function formatPayment(p: Payment, index?: number): string;
export declare function formatRefund(r: Refund, index?: number): string;
export declare function formatMandate(m: Mandate, index?: number): string;
export declare function formatSubscription(s: Subscription, index?: number): string;
export declare function formatPayout(p: Payout, index?: number): string;
export declare function formatBalance(b: Balance): string;
export declare function formatEvent(e: GcEvent, index?: number): string;
