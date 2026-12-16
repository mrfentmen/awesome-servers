export declare class NtrsError extends Error {
}
export declare function search(query: string, limit?: number, page?: number, center?: string, stiType?: string): Promise<string>;
export declare function record(id: string): Promise<string>;
export declare function facets(query: string, top?: number, center?: string, stiType?: string): Promise<string>;
