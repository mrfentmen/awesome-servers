export declare class ProtonDbError extends Error {
}
export interface Compatibility {
    appid: string;
    tier: string;
    best: string;
    confidence: string;
    trending: string;
    reports: string;
}
export declare function normaliseAppId(value: string): string;
export declare function compatibility(appid: string): Promise<Compatibility>;
export declare function formatCompatibility(find: Compatibility): string;
