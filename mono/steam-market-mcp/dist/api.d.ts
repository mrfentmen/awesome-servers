export declare class SteamMarketError extends Error {
}
export declare function normaliseAppId(value: string): string;
export interface Price {
    appid: string;
    item: string;
    currency: number;
    lowest: string;
    median: string;
    volume: string;
}
export declare function price(appid: string, item: string, currency: number): Promise<Price>;
export declare function formatPrice(value: Price): string;
