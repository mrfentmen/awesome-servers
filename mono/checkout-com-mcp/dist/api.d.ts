export declare function baseUrl(): string;
export declare class CheckoutError extends Error {
    readonly status?: number | undefined;
    constructor(message: string, status?: number | undefined);
}
export interface Payment {
    id: string;
    status: string;
    amount: number;
    currency: string;
    reference?: string;
    approved?: boolean;
    created_at?: string;
    payment_type?: string;
    customer?: {
        id?: string;
        email?: string;
        name?: string;
    };
    source?: {
        type?: string;
        last4?: string;
        scheme?: string;
    };
    response_summary?: string;
    response_code?: string;
}
export interface PaymentAction {
    id: string;
    type: string;
    processed_on?: string;
    response_code?: string;
    response_summary?: string;
    amount?: number;
}
export interface Refund {
    id: string;
    status?: string;
    amount?: number;
    currency?: string;
    reference?: string;
    payment_id?: string;
    action_id?: string;
    created_on?: string;
}
export interface Customer {
    id: string;
    email?: string;
    name?: string;
    created_on?: string;
}
export interface CardToken {
    token: string;
    type?: string;
    expires_on?: string;
}
export interface Instrument {
    id: string;
    type?: string;
    scheme?: string;
    last4?: string;
    expiry_month?: number;
    expiry_year?: number;
    fingerprint?: string;
}
export interface Dispute {
    id: string;
    category?: string;
    status?: string;
    amount?: number;
    currency?: string;
    payment_id?: string;
    received_on?: string;
    resolution_reason?: string;
}
export declare function createPayment(input: {
    token: string;
    amount: number;
    currency: string;
    reference?: string;
    capture?: boolean;
    customerEmail?: string;
    customerName?: string;
}): Promise<Payment>;
export declare function getPayment(paymentId: string): Promise<Payment>;
export declare function getPaymentActions(paymentId: string): Promise<PaymentAction[]>;
export declare function capturePayment(paymentId: string, amount?: number, reference?: string): Promise<PaymentAction>;
export declare function voidPayment(paymentId: string, reference?: string): Promise<PaymentAction>;
export declare function refundPayment(paymentId: string, amount?: number, reference?: string): Promise<Refund>;
export declare function getRefund(refundId: string): Promise<Refund>;
export declare function createCustomer(email: string, name?: string): Promise<Customer>;
export declare function getCustomer(customerId: string): Promise<Customer>;
export declare function createCardToken(input: {
    number: string;
    expiryMonth: number;
    expiryYear: number;
    cvv: string;
    name?: string;
}): Promise<CardToken>;
export declare function createInstrument(token: string): Promise<Instrument>;
export declare function getInstrument(instrumentId: string): Promise<Instrument>;
export declare function listDisputes(limit?: number): Promise<{
    data?: Dispute[];
}>;
export declare function getDispute(disputeId: string): Promise<Dispute>;
export declare function formatPayment(p: Payment): string;
export declare function formatAction(a: PaymentAction): string;
export declare function formatRefund(r: Refund): string;
export declare function formatCustomer(c: Customer): string;
export declare function formatInstrument(i: Instrument): string;
export declare function formatDispute(d: Dispute): string;
