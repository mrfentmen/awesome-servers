export declare class PostcodesError extends Error {
}
export declare function lookup(postcode: string): Promise<string>;
export declare function reverse(lat: number, lon: number, limit?: number): Promise<string>;
