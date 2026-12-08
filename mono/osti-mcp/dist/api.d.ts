export declare class OstiError extends Error {
}
export interface SearchOptions {
    q?: string;
    limit?: number;
    page?: number;
    title?: string;
    author?: string;
    subject?: string;
    productType?: string;
    researchOrg?: string;
    sponsorOrg?: string;
    dateStart?: string;
    dateEnd?: string;
}
export declare function search(opts: SearchOptions): Promise<string>;
export declare function record(id: string): Promise<string>;
