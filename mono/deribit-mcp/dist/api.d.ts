export declare class DeribitError extends Error {
}
export declare function instruments(currency?: string, kind?: string, limit?: number): Promise<string>;
export declare function ticker(instrument: string): Promise<string>;
