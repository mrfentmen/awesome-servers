export declare class SteamTagsError extends Error {
}
export interface SteamTag {
    id: string;
    name: string;
}
export declare function tags(query: string | undefined, limit: number): Promise<SteamTag[]>;
export declare function formatTags(query: string | undefined, list: SteamTag[]): string;
