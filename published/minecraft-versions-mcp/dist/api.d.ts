export declare class MinecraftVersionsError extends Error {
}
export interface Versions {
    latest: string;
    snapshot: string;
    list: string[];
}
export declare function versions(limit: number, includeSnapshots: boolean): Promise<Versions>;
export declare function formatVersions(find: Versions): string;
