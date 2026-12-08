export declare class ValorantError extends Error {
}
export declare function agents(): Promise<string[]>;
export declare function formatAgents(list: string[]): string;
export declare function maps(): Promise<string[]>;
export declare function formatMaps(list: string[]): string;
export declare function weapons(): Promise<string[]>;
export declare function formatWeapons(list: string[]): string;
export declare function ranks(): Promise<string[]>;
export declare function formatRanks(list: string[]): string;
