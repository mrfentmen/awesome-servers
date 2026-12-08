export declare class SteamSpyError extends Error {
}
export interface SpyApp {
    appid: string;
    name: string;
    developer: string;
    publisher: string;
    owners: string;
    ccu: string;
    positive: string;
    negative: string;
    tags: string[];
}
export declare function normaliseAppId(value: string): string;
export declare function app(appid: string): Promise<SpyApp>;
export declare function formatApp(find: SpyApp): string;
