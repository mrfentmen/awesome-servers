export declare class CheapSharkError extends Error {
}
export interface Deal {
    title: string;
    sale: string;
    normal: string;
    savings: string;
    store: string;
    url: string;
}
export declare function deals(store: string | undefined, limit: number): Promise<Deal[]>;
export declare function formatDeals(store: string | undefined, list: Deal[]): string;
export declare function stores(): Promise<{
    id: string;
    name: string;
}[]>;
export declare function formatStores(list: {
    id: string;
    name: string;
}[]): string;
