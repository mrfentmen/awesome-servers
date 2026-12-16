export declare class ZenodoError extends Error {
}
export declare function search(query: string, limit?: number): Promise<string>;
export declare function record(input: string): Promise<string>;
