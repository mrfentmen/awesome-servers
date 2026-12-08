export declare class ScieloError extends Error {
}
export declare function article(code: string): Promise<string>;
export declare function recentArticles(collection?: string, limit?: number, offset?: number, from?: string, until?: string): Promise<string>;
export declare function journal(issn: string, collection?: string): Promise<string>;
export declare function journals(collection?: string, limit?: number, offset?: number): Promise<string>;
export declare function collections(): Promise<string>;
