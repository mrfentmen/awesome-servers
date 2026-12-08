export declare class BillbeeError extends Error {
    readonly status?: number | undefined;
    constructor(message: string, status?: number | undefined);
}
export type JsonBody = Record<string, unknown>;
export interface Order {
    id: number;
    orderNumber: string;
    state: string;
    stateId?: number;
    shopName: string;
    orderDate: string;
    total?: number;
    currency: string;
    customerName: string;
}
export interface Customer {
    id: number;
    name: string;
    email: string;
    phone: string;
    city: string;
    country: string;
}
export interface Address {
    id: number;
    firstName: string;
    lastName: string;
    line1: string;
    line2: string;
    city: string;
    zip: string;
    country: string;
}
export interface Product {
    id: number;
    sku: string;
    title: string;
    price?: number;
    stock?: number;
    active?: boolean;
}
export interface ShippingCarrier {
    id: number;
    name: string;
}
export interface Webhook {
    id: number;
    type: string;
    targetUrl: string;
    active?: boolean;
}
export interface EnumEntry {
    id: number;
    name: string;
}
export declare function formatOrder(o: Order, index?: number): string;
export declare function formatOrders(orders: Order[], total?: number): string;
export declare function formatCustomer(c: Customer, index?: number): string;
export declare function formatCustomers(customers: Customer[], total?: number): string;
export declare function formatAddress(a: Address, index?: number): string;
export declare function formatAddresses(addresses: Address[]): string;
export declare function formatProduct(p: Product, index?: number): string;
export declare function formatProducts(products: Product[], total?: number): string;
export declare function formatCarriers(carriers: ShippingCarrier[]): string;
export declare function formatWebhooks(hooks: Webhook[]): string;
export declare function formatEnums(label: string, entries: EnumEntry[]): string;
export declare function formatInvoice(v: unknown, index: number): string;
export declare function formatInvoices(payload: unknown): string;
export declare function formatStockRows(payload: unknown): string;
export declare function formatRaw(payload: unknown): string;
export declare function listOrders(opts: {
    page?: number;
    pageSize?: number;
    minOrderDate?: string;
    maxOrderDate?: string;
    shopId?: number;
    orderStateId?: number;
}): Promise<string>;
export declare function createOrder(body: JsonBody): Promise<string>;
export declare function getOrder(id: number): Promise<string>;
export declare function patchOrder(id: number, patch: JsonBody): Promise<string>;
export declare function setOrderState(id: number, orderStateId: number, comment?: string, sendMail?: boolean, sendMessage?: boolean): Promise<string>;
export declare function addOrderShipment(id: number, shipment: JsonBody): Promise<string>;
export declare function addOrderTags(id: number, tags: string[]): Promise<string>;
export declare function sendOrderMessage(id: number, message: JsonBody): Promise<string>;
export declare function listInvoices(page?: number, pageSize?: number): Promise<string>;
export declare function findOrderByExtRef(extRef: string): Promise<string>;
export declare function listCustomers(page?: number, pageSize?: number): Promise<string>;
export declare function createCustomer(body: JsonBody): Promise<string>;
export declare function getCustomer(id: number): Promise<string>;
export declare function listCustomerOrders(id: number, page?: number, pageSize?: number): Promise<string>;
export declare function listCustomerAddresses(id: number): Promise<string>;
export declare function listProducts(page?: number, pageSize?: number): Promise<string>;
export declare function getProduct(id: number): Promise<string>;
export declare function patchProduct(id: number, patch: JsonBody): Promise<string>;
export declare function listProductStocks(page?: number, pageSize?: number): Promise<string>;
export declare function updateProductStock(productId: number, stock: number, extra?: JsonBody): Promise<string>;
export declare function listShippingCarriers(): Promise<string>;
export declare function listShippingProviders(): Promise<string>;
export declare function createShipmentWithLabel(body: JsonBody): Promise<string>;
export declare function listWebhooks(): Promise<string>;
export declare function createWebhook(body: JsonBody): Promise<string>;
export declare function deleteWebhook(id: number): Promise<string>;
export declare function listOrderStates(): Promise<string>;
export declare function listPaymentTypes(): Promise<string>;
export declare function listShippingCarrierEnums(): Promise<string>;
