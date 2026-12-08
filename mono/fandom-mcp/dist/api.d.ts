export declare class FandomError extends Error {
}
export interface WikiHit {
    title: string;
    snippet: string;
    words: number;
    url: string;
}
export declare function search(wiki: string, query: string, limit: number): Promise<WikiHit[]>;
export declare function formatSearch(wiki: string, query: string, list: WikiHit[]): string;
