export declare class SteamDealsError extends Error {
}
export interface Item {
    name: string;
    appid: number;
    discount: number;
    original: number | null;
    final: number;
    currency: string;
}
export type Category = "specials" | "top_sellers" | "new_releases";
export declare function formatDeals(heading: string, items: Item[]): string;
export declare function specials(limit: number): Promise<string>;
export declare function topSellers(limit: number): Promise<string>;
export declare function newReleases(limit: number): Promise<string>;
