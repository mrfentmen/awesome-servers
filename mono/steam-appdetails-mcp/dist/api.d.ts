export declare class SteamStoreError extends Error {
}
export declare function normaliseAppId(value: string): string;
export interface AppDetails {
    appid: string;
    name: string;
    type: string;
    free: boolean;
    description: string;
    developers: string[];
    publishers: string[];
    genres: string[];
    platforms: string[];
    release: string;
    comingSoon: boolean;
    price: string;
}
export interface SearchHit {
    appid: number;
    name: string;
    price: string;
    metascore: string;
    platforms: string[];
}
export declare function details(appid: string): Promise<AppDetails>;
export declare function formatDetails(item: AppDetails): string;
export declare function search(term: string, limit: number): Promise<SearchHit[]>;
export declare function formatSearch(term: string, hits: SearchHit[]): string;
