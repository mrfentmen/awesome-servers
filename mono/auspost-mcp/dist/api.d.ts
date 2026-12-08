export declare class AusPostError extends Error {
    readonly status?: number;
    constructor(message: string, status?: number);
}
export interface TrackingEvent {
    description?: string;
    date_time?: string;
    location?: string;
    status?: string;
}
export interface TrackedArticle {
    article_id?: string;
    article_status?: string;
    events?: TrackingEvent[];
}
export interface TrackingResult {
    tracking_id?: string;
    status?: string;
    articles?: TrackedArticle[];
    message?: string;
}
export interface TrackingResponse {
    tracking_results?: TrackingResult[];
    errors?: Array<{
        message?: string;
        code?: string;
    }>;
    [key: string]: unknown;
}
export interface Order {
    order_id?: string;
    order_status?: string;
    order_reference?: string;
    customer_reference?: string;
    created_at?: string;
    [key: string]: unknown;
}
export interface OrderList {
    orders?: Order[];
    [key: string]: unknown;
}
export interface Label {
    label_id?: string;
    label_status?: string;
    order_id?: string;
    tracking_id?: string;
    [key: string]: unknown;
}
export interface LabelList {
    labels?: Label[];
    [key: string]: unknown;
}
export interface PostageService {
    code?: string;
    name?: string;
    price?: string;
    max_extra_cover?: string;
    [key: string]: unknown;
}
export interface PostageServices {
    services?: PostageService[];
    [key: string]: unknown;
}
export interface PostageQuote {
    postage_result?: {
        service?: string;
        total_cost?: string;
        delivery_time?: string;
        costs?: Record<string, string>;
    };
    [key: string]: unknown;
}
export interface ParcelInput {
    fromPostcode: string;
    toPostcode: string;
    length: number;
    width: number;
    height: number;
    weight: number;
}
export declare function trackItems(trackingIds: string[]): Promise<TrackingResponse>;
export declare function createOrder(payload: Record<string, unknown>): Promise<Order>;
export declare function listOrders(params?: {
    page?: number;
    perPage?: number;
    status?: string;
}): Promise<OrderList>;
export declare function getOrder(orderId: string): Promise<Order>;
export declare function getOrderSummary(orderId: string): Promise<Record<string, unknown>>;
export declare function cancelOrder(orderId: string): Promise<Record<string, unknown>>;
export declare function createLabel(payload: Record<string, unknown>): Promise<Label>;
export declare function listLabels(params?: {
    page?: number;
    perPage?: number;
}): Promise<LabelList>;
export declare function getLabel(labelId: string): Promise<Label>;
export declare function getLabelDetails(labelId: string): Promise<Record<string, unknown>>;
export declare function createOrderLabels(orderId: string, payload?: Record<string, unknown>): Promise<Label>;
export declare function listDomesticServices(input: ParcelInput): Promise<PostageServices>;
export declare function calculateDomesticPostage(input: ParcelInput & {
    serviceCode: string;
}): Promise<PostageQuote>;
export declare function formatTracking(response: TrackingResponse): string;
export declare function formatOrder(order: Order): string;
export declare function formatOrderList(list: OrderList): string;
export declare function formatLabel(label: Label): string;
export declare function formatServices(response: PostageServices): string;
export declare function formatQuote(quote: PostageQuote): string;
