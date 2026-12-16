export declare class ArchiveError extends Error {
}
export declare function search(q: string, limit?: number, page?: number, mediatype?: string): Promise<string>;
export declare function item(id: string): Promise<string>;
