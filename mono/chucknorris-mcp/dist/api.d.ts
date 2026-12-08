export declare class ChuckNorrisError extends Error {
}
export declare function randomJoke(category?: string): Promise<string>;
export declare function categories(): Promise<string>;
