export declare class OpenCitationsError extends Error {
}
export declare function citations(doi: string, limit?: number): Promise<string>;
export declare function references(doi: string, limit?: number): Promise<string>;
export declare function counts(doi: string): Promise<string>;
