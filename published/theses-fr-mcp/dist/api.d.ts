export declare class ThesesError extends Error {
}
export declare function search(query: string, limit?: number, page?: number): Promise<string>;
export declare function record(id: string): Promise<string>;
