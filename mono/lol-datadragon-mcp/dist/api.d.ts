export declare class LoLDataError extends Error {
}
export declare function latestVersion(): Promise<string>;
export declare function champions(): Promise<{
    version: string;
    list: string[];
}>;
export declare function formatChampions(version: string, list: string[]): string;
export declare function items(): Promise<{
    version: string;
    list: string[];
}>;
export declare function formatItems(version: string, list: string[]): string;
