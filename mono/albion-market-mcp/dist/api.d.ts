export declare class AlbionMarketError extends Error {
}
export interface MarketRow {
    city: string;
    quality: string;
    sell: string;
    buy: string;
}
export interface Market {
    item: string;
    rows: MarketRow[];
}
export declare function prices(itemId: string, locations: string): Promise<Market>;
export declare function formatMarket(find: Market): string;
