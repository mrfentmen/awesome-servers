export declare class SteamTopSellersError extends Error {
}
export interface TopSeller {
    appId: string;
    name: string;
    price: string;
    discount: string;
}
export declare function topSellers(country: string, limit: number): Promise<TopSeller[]>;
export declare function formatTopSellers(country: string, list: TopSeller[]): string;
