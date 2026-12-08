export declare class NagerError extends Error {
}
export declare function countries(): Promise<string>;
export declare function holidays(country: string, year: number): Promise<string>;
export declare function next(country: string): Promise<string>;
