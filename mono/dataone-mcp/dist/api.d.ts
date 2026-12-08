export declare class DataoneError extends Error {
}
export interface SearchOptions {
    q?: string;
    limit?: number;
    page?: number;
}
export declare function search(opts: SearchOptions): Promise<string>;
export declare function record(id: string): Promise<string>;
export declare function facets(q: string, top?: number): Promise<string>;
