export declare class DataCiteError extends Error {
}
export declare function search(query: string, limit?: number): Promise<string>;
export declare function doi(input: string): Promise<string>;
