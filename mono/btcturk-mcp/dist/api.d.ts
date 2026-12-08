export declare class BtcTurkError extends Error {
}
export interface Ticker {
    pair: string;
    pairNormalized?: string;
    last: number;
    high: number;
    low: number;
    open: number;
    volume: number;
    average?: number;
    dailyPercent?: number;
    timestamp?: number;
    numerator?: string;
    denominator?: string;
}
export interface ExchangeInfo {
    timezone?: string;
    serverTime?: number;
    symbols: Array<{
        name: string;
        numerator: string;
        denominator: string;
        numeratorScale?: number;
        denominatorScale?: number;
        minimumOrderValue?: number;
        status?: string;
    }>;
}
export interface Balance {
    asset: string;
    free?: number;
    locked?: number;
    available?: number;
    total?: number;
}
export interface Trade {
    pair?: string;
    tid?: number;
    price: number;
    amount: number;
    side?: string;
    timestamp?: number;
}
export interface BtcTurkOrder {
    id?: string | number;
    pairSymbol?: string;
    orderType?: string;
    orderMethod?: string;
    price?: number;
    quantity?: number;
    quantityRemaining?: number;
    status?: string;
    createdAt?: number;
}
export declare function getAllTickers(): Promise<Ticker[]>;
export declare function getTicker(pair: string): Promise<Ticker>;
export declare function getExchangeInfo(): Promise<ExchangeInfo>;
export declare function getServerTime(): Promise<Record<string, unknown>>;
/** Order book levels come back as [price, amount] string pairs. */
export declare function getOrderbook(pair: string, limit?: number): Promise<{
    bids: string[][];
    asks: string[][];
}>;
export declare function getTrades(pair: string, last?: number): Promise<Trade[]>;
/** resolution is in minutes: 1, 15, 60, 240, 1440 and so on. */
export declare function getOhlc(pair: string, resolution?: number, from?: number, to?: number): Promise<unknown[][]>;
export declare function getBalances(): Promise<Balance[]>;
export declare function listOpenOrders(pair?: string): Promise<BtcTurkOrder[]>;
export interface PlaceOrderInput {
    pairSymbol: string;
    orderMethod: "market" | "limit" | "stopMarket" | "stopLimit";
    orderType: "buy" | "sell";
    quantity: number;
    price?: number;
    stopPrice?: number;
    clientOrderId?: string;
}
export declare function placeOrder(input: PlaceOrderInput): Promise<BtcTurkOrder>;
export declare function cancelOrder(orderId: string): Promise<unknown>;
export declare function formatTicker(t: Ticker): string;
export declare function formatTickerTable(tickers: Ticker[], limit?: number): string;
export declare function formatOrderbook(pair: string, book: {
    bids: string[][];
    asks: string[][];
}, depth?: number): string;
export declare function formatTrades(trades: Trade[]): string;
export declare function formatCandles(pair: string, rows: unknown[][]): string;
export declare function formatBalances(balances: Balance[]): string;
export declare function formatOrders(orders: BtcTurkOrder[]): string;
export declare function formatSymbols(info: ExchangeInfo): string;
